import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import legacy from '@vitejs/plugin-legacy';

/**
 * Safari 9 (iOS 9.3.5 / WebKit 601) can reject same-origin <link rel="stylesheet" crossorigin>
 * when Access-Control-Allow-Origin is absent. Also attaches `manifest="./offline.appcache"`
 * so iPad iOS 9.3.5 (which predates Service Workers) can cache all legacy game chunks for
 * 100% offline / Airplane Mode travel. Modern browsers ignore AppCache and use sw.js.
 */
function safari9OfflineAndStylesheetPlugin(): Plugin {
  return {
    name: 'safari9-offline-and-stylesheet',
    enforce: 'post',
    transformIndexHtml(html) {
      return html
        .replace(/<link rel="stylesheet" crossorigin /g, '<link rel="stylesheet" ')
        .replace(/<html lang="en">/, '<html lang="en" manifest="./offline.appcache">');
    },
    closeBundle() {
      const distDir = path.resolve(__dirname, 'dist');
      const assetsDir = path.join(distDir, 'assets');
      if (!fs.existsSync(assetsDir)) return;

      const files = fs.readdirSync(assetsDir);
      const cssFiles = files.filter((f) => f.endsWith('.css'));
      const legacyJs = files.filter(
        (f) => f.includes('-legacy-') && f.endsWith('.js') && !f.startsWith('index.esm-legacy-')
      );
      const modernJs = files.filter(
        (f) => !f.includes('-legacy-') && f.endsWith('.js') && !f.startsWith('index.esm-')
      );
      const fonts = files.filter((f) => f.endsWith('.woff2'));

      // 1. HTML5 AppCache manifest for iPad iOS 9.3.5 (Safari 9)
      const buildStamp = new Date().toISOString();
      const appcacheLines = [
        'CACHE MANIFEST',
        `# Rowan Learning World Offline Travel Cache - ${buildStamp}`,
        '',
        'CACHE:',
        './index.html',
        './legacy.css',
        './legacy.css?v=6',
        './icon.svg',
        ...cssFiles.map((f) => `./assets/${f}`),
        ...legacyJs.map((f) => `./assets/${f}`),
        '',
        'NETWORK:',
        '*',
        '',
        'FALLBACK:',
        '/ ./index.html',
        '',
      ];
      fs.writeFileSync(path.join(distDir, 'offline.appcache'), appcacheLines.join('\n'), 'utf8');

      // 2. JSON precache manifest for modern PWA Service Worker ("Download All Games for Offline")
      const modernUrls = [
        './',
        './index.html',
        './icon.svg',
        './manifest.webmanifest',
        ...cssFiles.map((f) => `./assets/${f}`),
        ...modernJs.map((f) => `./assets/${f}`),
        ...fonts.map((f) => `./assets/${f}`),
      ];
      fs.writeFileSync(
        path.join(distDir, 'offline-manifest.json'),
        JSON.stringify({ buildStamp, urls: modernUrls }, null, 2),
        'utf8'
      );
    },
  };
}

export default defineConfig({
  plugins: [
    react(),
    legacy({
      targets: ['ios >= 9', 'safari >= 9', 'android >= 5'],
      additionalLegacyPolyfills: ['regenerator-runtime/runtime'],
    }),
    safari9OfflineAndStylesheetPlugin(),
  ],
  base: './',
});
