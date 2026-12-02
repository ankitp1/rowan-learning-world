// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { initLegacySupportIfNeeded, isLegacyDevice } from '../core/legacyDevice';

describe('iOS 9.3.5 Legacy Compatibility Guardrails', () => {
  it('never statically imports firebase/app or firebase/firestore in sync.ts', () => {
    const syncSrc = fs.readFileSync(
      path.resolve(__dirname, '../core/sync.ts'),
      'utf8'
    );
    // Static runtime imports of firebase/app or firebase/firestore pull ES2020 BigInt
    // literals (`1000000000n`) into the legacy entry bundle and crash Safari 9.3.5.
    const staticImportRe = /^\s*import\s+(?!type\b)[^;]*['"]firebase\/(app|firestore)['"]/gm;
    expect(syncSrc.match(staticImportRe)).toBeNull();
    expect(syncSrc).toContain("import('firebase/app')");
    expect(syncSrc).toContain("import('firebase/firestore')");
  });

  it('installs fetch, replaceAll, and structuredClone polyfills when missing', () => {
    const origFetch = window.fetch;
    const origClone = window.structuredClone;
    try {
      // Simulate iOS 9.3.5 environment missing fetch & structuredClone
      // @ts-expect-error simulating missing browser API
      window.fetch = undefined;
      // @ts-expect-error simulating missing browser API
      window.structuredClone = undefined;

      initLegacySupportIfNeeded();

      expect(typeof window.fetch).toBe('function');
      expect(typeof window.structuredClone).toBe('function');
      expect(typeof String.prototype.replaceAll).toBe('function');
      expect('a-b-c'.replaceAll('-', '_')).toBe('a_b_c');
      expect(window.structuredClone({ a: [1, 2] })).toEqual({ a: [1, 2] });
    } finally {
      window.fetch = origFetch;
      window.structuredClone = origClone;
    }
  });

  it('detects legacy mode via ?legacy=1 query parameter', () => {
    const prev = window.location.href;
    window.history.pushState({}, '', '/?legacy=1');
    try {
      expect(isLegacyDevice()).toBe(true);
    } finally {
      window.history.pushState({}, '', prev);
    }
  });

  it('never uses `delete element.dataset.*` (throws TypeError in Safari 9 strict mode)', () => {
    const appsDir = path.resolve(__dirname, '../apps');
    for (const file of fs.readdirSync(appsDir)) {
      if (!file.endsWith('.tsx') && !file.endsWith('.ts')) continue;
      const src = fs.readFileSync(path.join(appsDir, file), 'utf8');
      expect(src, `${file} should use removeAttribute instead of delete .dataset`).not.toMatch(
        /delete\s+[^;]*\.dataset\./
      );
    }
  });
});
