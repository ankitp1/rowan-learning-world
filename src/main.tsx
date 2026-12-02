import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/fredoka';
import App from './App';
import { initErrorLogging } from './core/errorLog';
import { initLegacySupportIfNeeded } from './core/legacyDevice';
import { initTVOptimization } from './core/tv';
import './styles.css';

initLegacySupportIfNeeded();
initErrorLogging();
initTVOptimization();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').then((reg) => {
      // Promptly check for updates
      void reg.update();
      reg.addEventListener('updatefound', () => {
        const worker = reg.installing;
        if (worker) {
          worker.addEventListener('statechange', () => {
            if (worker.state === 'activated' && navigator.serviceWorker.controller) {
              window.location.reload();
            }
          });
        }
      });
    }).catch(() => {});
  });
}
