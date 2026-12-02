import { useState } from 'react';
import {
  clearErrorLogs,
  copyTextCompat,
  formatBugReportMarkdown,
  getErrorLogs,
  logClientError,
} from '../core/errorLog';
import { isLegacyDevice } from '../core/legacyDevice';
import { useBackHandler } from '../core/nav';
import { pullAndMergeNow, pushNow, useSyncStatus } from '../core/sync';

export function ErrorLogModal({ onClose }: { onClose: () => void }) {
  const [logs, setLogs] = useState(() => getErrorLogs());
  const [copied, setCopied] = useState(false);
  const [syncMsg, setSyncMsg] = useState('');
  const syncStatus = useSyncStatus();

  useBackHandler(() => {
    onClose();
    return true;
  }, true);

  const handleCopy = () => {
    const report = formatBugReportMarkdown(logs);
    const ok = copyTextCompat(report);
    setCopied(ok);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleSync = async () => {
    setSyncMsg('Syncing...');
    await pullAndMergeNow();
    await pushNow();
    setLogs(getErrorLogs());
    setSyncMsg('Synced!');
    setTimeout(() => setSyncMsg(''), 2000);
  };

  const handleClear = () => {
    clearErrorLogs();
    setLogs([]);
  };

  const handleManualNote = () => {
    logClientError('manual', 'Manual diagnostic snapshot triggered by user');
    setLogs(getErrorLogs());
    void pushNow();
  };

  return (
    <div className="overlay" style={{ zIndex: 95 }} onClick={onClose}>
      <div
        className="card"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: '640px',
          maxHeight: '86vh',
          overflowY: 'auto',
          textAlign: 'left',
          padding: '20px 22px',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            width: '100%',
            marginBottom: '6px',
          }}
        >
          <h2 style={{ margin: 0 }}>🐛 Diagnostics &amp; Bug Reports</h2>
          <button className="btn mini" onClick={onClose} aria-label="Close diagnostics">
            ✕
          </button>
        </div>

        <p className="small" style={{ textAlign: 'left', margin: '0 0 10px' }}>
          Device: <b>{isLegacyDevice() ? 'iPad / Legacy Browser' : 'Modern Browser'}</b> ·{' '}
          {typeof window !== 'undefined' ? `${window.innerWidth}×${window.innerHeight}` : ''} ·
          Cloud Sync: <b>{syncStatus.state}</b> ({syncStatus.code})
        </p>

        <div className="row" style={{ justifyContent: 'flex-start', marginBottom: '12px' }}>
          <button className="btn primary" style={{ padding: '8px 16px', fontSize: '15px' }} onClick={handleCopy}>
            {copied ? '✅ Copied Report!' : '📋 Copy Bug Report'}
          </button>
          <button className="btn" style={{ padding: '8px 16px', fontSize: '15px' }} onClick={handleSync}>
            🔄 {syncMsg || 'Sync Logs Now'}
          </button>
          <button className="btn" style={{ padding: '8px 14px', fontSize: '14px' }} onClick={handleManualNote}>
            📸 Log Snapshot
          </button>
          {logs.length > 0 && (
            <button className="btn" style={{ padding: '8px 14px', fontSize: '14px' }} onClick={handleClear}>
              🗑️ Clear
            </button>
          )}
        </div>

        <p className="small" style={{ textAlign: 'left', margin: '0 0 10px' }}>
          Errors captured on your iPad automatically sync to your family cloud code — open this screen on your laptop anytime to copy &amp; paste straight into chat for an instant fix.
        </p>

        {logs.length === 0 ? (
          <div
            style={{
              background: '#dcfce7',
              color: '#166534',
              padding: '14px 16px',
              borderRadius: '16px',
              fontWeight: 700,
              width: '100%',
            }}
          >
            ✅ No errors recorded! Everything is running smoothly.
          </div>
        ) : (
          <div style={{ width: '100%' }}>
            {logs.map((entry) => (
              <div
                key={entry.id}
                style={{
                  background: '#fff1f2',
                  border: '2px solid #fda4af',
                  borderRadius: '14px',
                  padding: '10px 12px',
                  marginBottom: '8px',
                  fontSize: '13px',
                  color: '#1e293b',
                  wordBreak: 'break-word',
                }}
              >
                <div style={{ fontWeight: 800, marginBottom: '3px', color: '#9f1239' }}>
                  {entry.legacy ? '📱 iPad/Legacy' : '💻 Modern'} · [{entry.source}] ·{' '}
                  <code>{entry.route}</code> · {new Date(entry.at).toLocaleTimeString()}
                </div>
                <div style={{ fontWeight: 700 }}>{entry.message}</div>
                {entry.stack && (
                  <pre
                    style={{
                      margin: '6px 0 0',
                      padding: '6px 8px',
                      background: 'rgba(15,23,42,0.08)',
                      borderRadius: '8px',
                      fontSize: '11px',
                      overflowX: 'auto',
                      whiteSpace: 'pre-wrap',
                    }}
                  >
                    {entry.stack.slice(0, 350)}
                  </pre>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
