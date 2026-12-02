import { useState } from 'react';
import { isLegacyDevice } from '../core/legacyDevice';
import { useBackHandler } from '../core/nav';
import {
  getAppCacheSummary,
  isBrowserOnline,
  isManualOfflineMode,
  prepareAllGamesOffline,
  setOfflineMode,
  useOfflineMode,
} from '../core/offline';
import { pullAndMergeNow, pushNow } from '../core/sync';

export function OfflineTravelModal({ onClose }: { onClose: () => void }) {
  const offline = useOfflineMode();
  const manualOffline = isManualOfflineMode();
  const onlineNow = isBrowserOnline();
  const legacy = isLegacyDevice();
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState(() =>
    !onlineNow
      ? '✈️ No Wi-Fi detected — Offline Mode is active automatically! All games & progress save locally.'
      : legacy
      ? getAppCacheSummary().label
      : 'Tap below on Wi-Fi to download every game for flights & travel. Offline Mode activates automatically whenever Wi-Fi drops!'
  );

  useBackHandler(() => {
    onClose();
    return true;
  }, true);

  const handleDownloadAll = async () => {
    setBusy(true);
    const res = await prepareAllGamesOffline((done, total, text) => {
      setStatusMsg(`${text} (${Math.round((done / Math.max(1, total)) * 100)}%)`);
    });
    setStatusMsg(res.message);
    setBusy(false);
  };

  const handleToggleOffline = () => {
    const next = !manualOffline;
    setOfflineMode(next);
    if (!next && navigator.onLine) {
      setStatusMsg('🌐 Back Online! Syncing your stars & progress...');
      void pullAndMergeNow().then(() => pushNow());
    } else if (next) {
      setStatusMsg('✈️ Forced Offline Mode ON — Cloud sync paused until you switch back to Auto.');
    }
  };

  return (
    <div className="overlay" style={{ zIndex: 95 }} onClick={onClose}>
      <div
        className="card"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: '580px',
          maxHeight: '86vh',
          overflowY: 'auto',
          textAlign: 'left',
          padding: '22px 24px',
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
          <h2 style={{ margin: 0 }}>✈️ Offline &amp; Flight Mode</h2>
          <button className="btn mini" onClick={onClose} aria-label="Close offline settings">
            ✕
          </button>
        </div>

        <p className="small" style={{ textAlign: 'left', margin: '0 0 12px' }}>
          All Reading, Math, Brain Island (Rush Hour, Robot Turtles, Connect Four, Track Builder, Junior Sudoku, Battleship, Tower Puzzle), and Geography games run <b>100% locally with zero Wi-Fi</b> once cached!
        </p>

        <div
          style={{
            background: offline ? '#fef3c7' : '#e0f2fe',
            border: offline ? '2px solid #f59e0b' : '2px solid #38bdf8',
            color: '#0f172a',
            borderRadius: '16px',
            padding: '12px 14px',
            marginBottom: '14px',
            fontSize: '14px',
            fontWeight: 700,
            width: '100%',
          }}
        >
          {statusMsg}
        </div>

        <div className="row" style={{ justifyContent: 'flex-start', marginBottom: '14px' }}>
          <button
            className="btn primary"
            disabled={busy}
            onClick={handleDownloadAll}
            style={{ padding: '10px 18px', fontSize: '15px' }}
          >
            {busy ? '⏳ Downloading...' : '⬇️ Download All Games for Offline'}
          </button>

          <button
            className="btn"
            onClick={handleToggleOffline}
            style={{
              padding: '10px 18px',
              fontSize: '15px',
              background: offline ? '#facc15' : '#ffffff',
              color: '#0f172a',
            }}
          >
            {manualOffline
              ? '✈️ Forced Offline: ON (Tap for Auto)'
              : !onlineNow
              ? '✈️ Auto-Offline (No Wi-Fi)'
              : '🌐 Auto-Detect Wi-Fi (Tap to Force Offline)'}
          </button>
        </div>

        <div
          style={{
            background: '#f8fafc',
            borderRadius: '14px',
            padding: '12px 14px',
            fontSize: '13px',
            color: '#334155',
            lineHeight: 1.5,
            width: '100%',
          }}
        >
          <b>Checklist before your flight:</b>
          <div>1. Open the app on Wi-Fi and tap <b>Download All Games for Offline</b>.</div>
          <div>
            2. On iPad Safari, tap <b>Share → Add to Home Screen</b> so it launches full-screen even in Airplane Mode.
          </div>
          <div>
            3. Switch <b>Offline Mode: ON</b> during travel. Stars &amp; progress save locally and auto-sync when you turn it back OFF on Wi-Fi!
          </div>
        </div>
      </div>
    </div>
  );
}
