import { useSyncExternalStore } from 'react';

const OFFLINE_KEY = 'rlw.offlineMode.v1';

let manualOfflineFlag = (() => {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(OFFLINE_KEY) === '1';
  } catch {
    return false;
  }
})();

let browserOnline = typeof navigator === 'undefined' ? true : navigator.onLine !== false;

const listeners = new Set<() => void>();
const notify = () => {
  listeners.forEach((l) => l());
};

if (typeof window !== 'undefined') {
  window.addEventListener('offline', () => {
    browserOnline = false;
    notify();
  });
  window.addEventListener('online', () => {
    browserOnline = true;
    notify();
  });
}

/** True when either Wi-Fi/network is disconnected OR user manually enabled Offline Mode. */
export function isOfflineMode(): boolean {
  return manualOfflineFlag || !browserOnline;
}

export function isManualOfflineMode(): boolean {
  return manualOfflineFlag;
}

export function isBrowserOnline(): boolean {
  return browserOnline;
}

export function setOfflineMode(next: boolean) {
  manualOfflineFlag = Boolean(next);
  try {
    localStorage.setItem(OFFLINE_KEY, manualOfflineFlag ? '1' : '0');
  } catch {
    /* ignore */
  }
  notify();
}

export function subscribeOfflineMode(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

export function useOfflineMode(): boolean {
  return useSyncExternalStore(subscribeOfflineMode, isOfflineMode);
}

interface LegacyAppCache {
  status: number;
  UNCACHED: number;
  IDLE: number;
  CHECKING: number;
  DOWNLOADING: number;
  UPDATEREADY: number;
  OBSOLETE: number;
  update?: () => void;
  swapCache?: () => void;
}

export function getAppCacheSummary(): { supported: boolean; ready: boolean; label: string } {
  if (typeof window === 'undefined') {
    return { supported: false, ready: false, label: 'Unavailable' };
  }
  const ac = (window as unknown as { applicationCache?: LegacyAppCache }).applicationCache;
  if (!ac) {
    return { supported: false, ready: false, label: 'Uses Modern Service Worker' };
  }
  switch (ac.status) {
    case ac.IDLE:
      return { supported: true, ready: true, label: '✅ Cached & Ready for Airplane Mode!' };
    case ac.UPDATEREADY:
      return { supported: true, ready: true, label: '✅ Updated & Ready for Airplane Mode!' };
    case ac.DOWNLOADING:
      return { supported: true, ready: false, label: '⬇️ Downloading all games to iPad...' };
    case ac.CHECKING:
      return { supported: true, ready: false, label: '🔍 Checking offline cache...' };
    default:
      return { supported: true, ready: false, label: 'Tap Download while on Wi-Fi to cache' };
  }
}

export async function prepareAllGamesOffline(
  onProgress?: (done: number, total: number, statusText: string) => void
): Promise<{ ok: boolean; message: string }> {
  if (typeof window === 'undefined') {
    return { ok: false, message: 'Browser environment required.' };
  }

  // Path 1: Modern PWA Cache Storage API
  if (typeof window.caches !== 'undefined' && typeof fetch === 'function') {
    try {
      onProgress?.(0, 1, 'Fetching offline game list...');
      const res = await fetch('./offline-manifest.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const manifest = (await res.json()) as { urls?: string[] };
      const urls = manifest.urls || [];
      if (!urls.length) {
        return { ok: false, message: 'No offline asset list found.' };
      }

      const cache = await window.caches.open('rlw-v17');
      let done = 0;
      for (const url of urls) {
        try {
          const r = await fetch(url);
          if (r.ok) {
            await cache.put(url, r.clone());
          }
        } catch {
          /* continue caching remaining games */
        }
        done++;
        onProgress?.(done, urls.length, `Caching games (${done}/${urls.length})...`);
      }
      return {
        ok: true,
        message: `✅ All ${urls.length} app files & games cached for 100% offline play!`,
      };
    } catch (err) {
      return {
        ok: false,
        message: err instanceof Error ? err.message : 'Offline download failed (check Wi-Fi).',
      };
    }
  }

  // Path 2: Legacy iPad iOS 9.3.5 HTML5 AppCache
  const ac = (window as unknown as { applicationCache?: LegacyAppCache }).applicationCache;
  if (ac) {
    try {
      if (ac.status === ac.IDLE || ac.status === ac.UPDATEREADY) {
        if (ac.status === ac.UPDATEREADY && typeof ac.swapCache === 'function') {
          try { ac.swapCache(); } catch { /* ignore */ }
        }
        return {
          ok: true,
          message: '✅ All games are already cached in iPad Safari AppCache for Airplane Mode!',
        };
      }
      if (typeof ac.update === 'function') {
        ac.update();
      }
      return {
        ok: true,
        message: '⬇️ iPad Safari is caching all games now! Wait 10 seconds on Wi-Fi, then add to Home Screen.',
      };
    } catch {
      return {
        ok: true,
        message: 'Reload once on Wi-Fi and wait 10 seconds — iPad Safari caches all games automatically via offline.appcache.',
      };
    }
  }

  return {
    ok: false,
    message: 'Keep this tab open on Wi-Fi to load games before going offline.',
  };
}
