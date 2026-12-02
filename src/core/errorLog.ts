import { getDB, getDeviceId, update, type ErrorLogEntry } from './db';
import { isLegacyDevice } from './legacyDevice';

const LOCAL_LOG_KEY = 'rlw.errorLog.v1';
const MAX_LOGS = 25;

let currentRoute = 'boot';
let installed = false;
let lastMsgKey = '';
let lastMsgAt = 0;

export function setCurrentErrorRoute(route: string) {
  currentRoute = route || 'unknown';
}

function readLocalLogs(): ErrorLogEntry[] {
  try {
    const raw = localStorage.getItem(LOCAL_LOG_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalLogs(entries: ErrorLogEntry[]) {
  try {
    localStorage.setItem(LOCAL_LOG_KEY, JSON.stringify(entries.slice(0, MAX_LOGS)));
  } catch {
    /* ignore storage quota */
  }
}

export function getErrorLogs(): ErrorLogEntry[] {
  const fromDb = getDB().errorLogs ?? [];
  const fromLocal = readLocalLogs();
  const byId = new Map<string, ErrorLogEntry>();
  for (const e of fromLocal) byId.set(e.id, e);
  for (const e of fromDb) byId.set(e.id, e);
  return [...byId.values()].sort((a, b) => b.at - a.at).slice(0, MAX_LOGS);
}

export function clearErrorLogs() {
  writeLocalLogs([]);
  try {
    update((d) => {
      d.errorLogs = [];
    });
  } catch {
    /* ignore */
  }
}

export function logClientError(
  source: ErrorLogEntry['source'],
  message: string,
  stack?: string
) {
  if (typeof window === 'undefined') return;
  const cleanMsg = String(message || 'Unknown error').slice(0, 400);
  const now = Date.now();
  const dedupeKey = `${source}|${currentRoute}|${cleanMsg}`;
  if (dedupeKey === lastMsgKey && now - lastMsgAt < 3000) return;
  lastMsgKey = dedupeKey;
  lastMsgAt = now;

  const entry: ErrorLogEntry = {
    id: `${now}-${Math.random().toString(36).slice(2, 7)}`,
    at: now,
    source,
    message: cleanMsg,
    stack: stack ? String(stack).slice(0, 1200) : undefined,
    route: currentRoute,
    deviceId: getDeviceId(),
    legacy: isLegacyDevice(),
    viewport: `${window.innerWidth || 0}x${window.innerHeight || 0}`,
    ua: (navigator.userAgent || '').slice(0, 220),
  };

  const nextLocal = [entry, ...readLocalLogs()].slice(0, MAX_LOGS);
  writeLocalLogs(nextLocal);

  // Also store into synced DB so errors from an iPad automatically appear on desktop & cloud sync!
  try {
    update((d) => {
      const existing = d.errorLogs ?? [];
      d.errorLogs = [entry, ...existing].slice(0, MAX_LOGS);
    });
  } catch {
    /* ignore if DB unavailable during early crash */
  }
}

export function initErrorLogging() {
  if (installed || typeof window === 'undefined') return;
  installed = true;

  const prevOnError = window.onerror;
  window.onerror = function (msg, url, line, col, err) {
    const loc = url ? ` (${url}:${line ?? 0}:${col ?? 0})` : '';
    const stack = err && err.stack ? err.stack : undefined;
    logClientError('onerror', `${String(msg)}${loc}`, stack);
    if (typeof prevOnError === 'function') {
      return prevOnError.call(this, msg, url, line, col, err);
    }
    return false;
  };

  window.addEventListener('unhandledrejection', (evt: PromiseRejectionEvent) => {
    const reason = evt && evt.reason;
    const msg =
      reason instanceof Error
        ? reason.message
        : typeof reason === 'string'
        ? reason
        : 'Unhandled promise rejection';
    const stack = reason instanceof Error ? reason.stack : undefined;
    logClientError('unhandledrejection', msg, stack);
  });

  const origConsoleError = console.error;
  console.error = function (...args: unknown[]) {
    try {
      const joined = args
        .map((a) => (a instanceof Error ? `${a.message}\n${a.stack ?? ''}` : String(a)))
        .join(' ');
      // Skip noisy jsdom/React test warnings
      if (
        joined &&
        !/Not implemented: HTMLMediaElement|Warning: ReactDOMTestUtils|act\(\.\.\.\)/i.test(joined)
      ) {
        logClientError('console', joined.slice(0, 400));
      }
    } catch {
      /* ignore */
    }
    return origConsoleError.apply(console, args);
  };
}

export function formatBugReportMarkdown(entries = getErrorLogs()): string {
  const deviceSummary =
    typeof window !== 'undefined'
      ? `LegacyMode=${isLegacyDevice()} | Viewport=${window.innerWidth}x${window.innerHeight} | UA=${navigator.userAgent}`
      : 'N/A';

  if (entries.length === 0) {
    return `## Rowan's Learning World — Diagnostic Report\n- **Device:** ${deviceSummary}\n- **Captured Errors:** 0\n`;
  }

  const lines = [
    `## Rowan's Learning World — Auto Bug Report (${entries.length} error${entries.length === 1 ? '' : 's'})`,
    `- **Current Device:** ${deviceSummary}`,
    '',
  ];

  for (const e of entries.slice(0, 10)) {
    const timeStr = new Date(e.at).toISOString();
    lines.push(
      `### [${e.source}] \`${e.route}\` (${e.legacy ? 'iPad/Legacy' : 'Modern'}, ${e.viewport}) — ${timeStr}`
    );
    lines.push(`- **Message:** \`${e.message}\``);
    lines.push(`- **UA:** \`${e.ua}\``);
    if (e.stack) {
      lines.push('```');
      lines.push(e.stack.slice(0, 600));
      lines.push('```');
    }
    lines.push('');
  }
  return lines.join('\n');
}

export function copyTextCompat(text: string): boolean {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      void navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to legacy textarea copy */
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.top = '0';
    ta.style.left = '0';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}
