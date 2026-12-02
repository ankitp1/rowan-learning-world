import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import legacy from '@vitejs/plugin-legacy';

/**
 * Safari 9 (iOS 9.3.5 / WebKit 601) can reject same-origin <link rel="stylesheet" crossorigin>
 * when Access-Control-Allow-Origin is absent. Removing `crossorigin` from stylesheet links
 * guarantees the main CSS always loads cleanly on Safari 9 while keeping modern behavior intact.
 */
function safari9StylesheetFix(): Plugin {
  return {
    name: 'safari9-stylesheet-fix',
    enforce: 'post',
    transformIndexHtml(html) {
      return html.replace(/<link rel="stylesheet" crossorigin /g, '<link rel="stylesheet" ');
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
    safari9StylesheetFix(),
  ],
  base: './',
});
