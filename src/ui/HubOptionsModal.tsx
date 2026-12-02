import { useEffect } from 'react';
import { getErrorLogs } from '../core/errorLog';
import { useOfflineMode } from '../core/offline';
import type { Theme } from '../core/types';
import { focusFirst, useBackHandler } from '../core/nav';

export function HubOptionsModal({
  theme,
  profileName,
  currentAge,
  onOpenThemePicker,
  onOpenAgeModal,
  onOpenStickerBook,
  onOpenTour,
  onOpenQuest,
  onStartMission,
  onOpenOffline,
  onOpenDiagnostics,
  onOpenGrownUps,
  onClose,
}: {
  theme: Theme;
  profileName: string;
  currentAge?: number;
  onOpenThemePicker: () => void;
  onOpenAgeModal: () => void;
  onOpenStickerBook: () => void;
  onOpenTour?: () => void;
  onOpenQuest?: () => void;
  onStartMission?: () => void;
  onOpenOffline?: () => void;
  onOpenDiagnostics?: () => void;
  onOpenGrownUps: () => void;
  onClose: () => void;
}) {
  const errorCount = getErrorLogs().length;
  const offline = useOfflineMode();
  const handleClose = () => {
    onClose();
    setTimeout(() => {
      document.getElementById('hub-menu-btn')?.focus();
    }, 40);
  };

  // Pressing TV remote Back button or Escape closes this menu cleanly without navigating away from Hub
  useBackHandler(() => {
    handleClose();
    return true;
  }, true);

  // Focus the first tile on TV/remote mount
  useEffect(() => {
    const timer = setTimeout(() => focusFirst(), 40);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="overlay" onClick={handleClose}>
      <div
        className="card hub-options-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="hub-options-title"
      >
        <div className="modal-header-row">
          <h2 id="hub-options-title">⚙️ Adventure Menu</h2>
          <button className="modal-close-btn" onClick={handleClose} aria-label="Close menu">✕</button>
        </div>
        <p className="modal-sub">Options, character companion, and parent settings</p>

        <div className="hub-options-grid">
          <button
            className="option-tile"
            data-autofocus
            onClick={() => { onClose(); onOpenThemePicker(); }}
            aria-label="Change character companion and theme"
          >
            <span className="tile-icon">{theme.emoji}</span>
            <div className="tile-text">
              <b>Change Buddy & Look</b>
              <small>With {theme.helper.name}</small>
            </div>
            <span className="tile-arrow">➔</span>
          </button>

          <button
            className="option-tile"
            onClick={() => { onClose(); onOpenAgeModal(); }}
            aria-label="Adjust age and difficulty level"
          >
            <span className="tile-icon">🎯</span>
            <div className="tile-text">
              <b>Age & Learning Level</b>
              <small>{currentAge ? `Calibrated for Age ${currentAge === 8 ? '8+' : currentAge}` : 'Adjust level'}</small>
            </div>
            <span className="tile-arrow">➔</span>
          </button>

          <button
            className="option-tile"
            onClick={() => { onClose(); onOpenStickerBook(); }}
            aria-label="View sticker album"
          >
            <span className="tile-icon">📖</span>
            <div className="tile-text">
              <b>Sticker Album</b>
              <small>View collected badges & stars</small>
            </div>
            <span className="tile-arrow">➔</span>
          </button>

          {onOpenTour && (
            <button
              className="option-tile"
              onClick={() => { onClose(); onOpenTour(); }}
              aria-label="Open welcome tour"
            >
              <span className="tile-icon">💡</span>
              <div className="tile-text">
                <b>Welcome Tour</b>
                <small>How {profileName}'s World works</small>
              </div>
              <span className="tile-arrow">➔</span>
            </button>
          )}

          {onOpenQuest && (
            <button
              className="option-tile"
              onClick={() => { onClose(); onOpenQuest(); }}
              aria-label="Open today's real-world quest"
            >
              <span className="tile-icon">🏡</span>
              <div className="tile-text">
                <b>Real-World Quest</b>
                <small>Fun screen-free activity at home</small>
              </div>
              <span className="tile-arrow">➔</span>
            </button>
          )}

          {onStartMission && (
            <button
              className="option-tile"
              onClick={() => { onClose(); onStartMission(); }}
              aria-label="Start a 5-activity adventure mission"
            >
              <span className="tile-icon">🗺️</span>
              <div className="tile-text">
                <b>Start a Mission</b>
                <small>5 quick activities &amp; a sticker chest</small>
              </div>
              <span className="tile-arrow">➔</span>
            </button>
          )}

          {onOpenOffline && (
            <button
              className="option-tile"
              onClick={() => { onClose(); onOpenOffline(); }}
              aria-label="Offline and flight travel mode"
            >
              <span className="tile-icon">✈️</span>
              <div className="tile-text">
                <b>Offline &amp; Flight Mode</b>
                <small>
                  {offline ? 'Offline Mode ON · Playing locally' : 'Download all games for no-Wi-Fi travel'}
                </small>
              </div>
              <span className="tile-arrow">➔</span>
            </button>
          )}

          {onOpenDiagnostics && (
            <button
              className="option-tile"
              onClick={() => { onClose(); onOpenDiagnostics(); }}
              aria-label="Open diagnostics and bug report logs"
            >
              <span className="tile-icon">🐛</span>
              <div className="tile-text">
                <b>Diagnostics &amp; Bug Report</b>
                <small>
                  {errorCount > 0
                    ? `${errorCount} error${errorCount === 1 ? '' : 's'} logged · Tap to view`
                    : 'View & sync device error logs'}
                </small>
              </div>
              <span className="tile-arrow">➔</span>
            </button>
          )}

          <button
            className="option-tile grownups-tile"
            onClick={() => { onClose(); onOpenGrownUps(); }}
            aria-label="Open grown-ups parent mode and progress report"
          >
            <span className="tile-icon">🔒</span>
            <div className="tile-text">
              <b>Parent Mode & Report</b>
              <small>Curriculum, time limits & PIN</small>
            </div>
            <span className="tile-arrow">➔</span>
          </button>
        </div>

        <div className="modal-footer-row">
          <button className="btn modal-done-btn" onClick={handleClose}>
            Back to Adventure
          </button>
        </div>
      </div>
    </div>
  );
}
