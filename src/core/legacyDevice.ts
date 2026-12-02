/**
 * Old-device detection & isolated compatibility layer (e.g. iPad on iOS 9.3.5 / Safari 9).
 *
 * Modern devices (phones, laptops, Chromecast/TV) do NOT load legacy.css or run
 * legacy shims, so they have zero visual or performance compromise.
 */

export function isLegacyDevice(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (window.location.search.indexOf('legacy=1') !== -1) return true;
    const ua = navigator.userAgent || '';
    // iOS 9, 10, 11, 12 or old Android WebView
    if (/OS [5-9]_|OS 1[0-2]_/.test(ua)) return true;
    if (typeof window.PointerEvent === 'undefined') return true;
    if (typeof window.CSS === 'undefined' || typeof window.CSS.supports !== 'function') return true;
    if (!window.CSS.supports('display', 'grid') || !window.CSS.supports('inset', '0px')) return true;
  } catch {
    return true;
  }
  return false;
}

export function initLegacySupportIfNeeded() {
  if (typeof window === 'undefined') return;

  // 0. Safe polyfill for String.prototype.replaceAll (ES2021 — missing on iOS < 15)
  const strProto = String.prototype as unknown as {
    replaceAll?: (search: string | RegExp, replacement: string) => string;
  };
  if (typeof strProto.replaceAll !== 'function') {
    strProto.replaceAll = function (
      this: string,
      search: string | RegExp,
      replacement: string
    ): string {
      if (search instanceof RegExp) {
        return this.replace(search, replacement);
      }
      return this.split(String(search)).join(replacement);
    };
  }

  // 1. Safe polyfill for structuredClone (missing on iOS < 15.4)
  if (typeof window.structuredClone !== 'function') {
    (window as unknown as { structuredClone: <T>(v: T) => T }).structuredClone = <T>(val: T): T =>
      val === undefined ? val : JSON.parse(JSON.stringify(val));
  }

  // 2. Safe polyfill for webkitAudioContext (iOS 9.3.5)
  const w = window as unknown as {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
    fetch?: typeof fetch;
    CustomEvent?: typeof CustomEvent;
    Event?: typeof Event;
  };
  if (!w.AudioContext && w.webkitAudioContext) {
    w.AudioContext = w.webkitAudioContext;
  }

  // 3. Safe XHR-backed fetch polyfill (window.fetch is completely missing on iOS 9.3.5!)
  if (typeof w.fetch !== 'function') {
    w.fetch = ((input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      return new Promise((resolve, reject) => {
        try {
          const url = typeof input === 'string' ? input : String(input);
          const xhr = new XMLHttpRequest();
          xhr.open((init && init.method) || 'GET', url, true);
          if (init && init.headers && typeof init.headers === 'object') {
            const hdrs = init.headers as Record<string, string>;
            Object.keys(hdrs).forEach((k) => xhr.setRequestHeader(k, hdrs[k]));
          }
          xhr.onload = () => {
            const text = xhr.responseText || '';
            const status = xhr.status === 1223 ? 204 : xhr.status;
            const ok = status >= 200 && status < 300;
            resolve({
              ok,
              status,
              statusText: xhr.statusText || '',
              text: () => Promise.resolve(text),
              json: () => {
                try {
                  return Promise.resolve(JSON.parse(text));
                } catch (err) {
                  return Promise.reject(err);
                }
              },
            } as unknown as Response);
          };
          xhr.onerror = () => reject(new TypeError('Network request failed'));
          xhr.ontimeout = () => reject(new TypeError('Network request timed out'));
          xhr.send((init && (init.body as Document | XMLHttpRequestBodyInit | null)) || null);
        } catch (err) {
          reject(err);
        }
      });
    }) as typeof fetch;
  }

  // 4. Safe CustomEvent constructor polyfill for older WebKit
  if (typeof w.CustomEvent !== 'function') {
    const CustomEventPolyfill = function <T>(
      type: string,
      params?: CustomEventInit<T>
    ): CustomEvent<T> {
      const p = params || { bubbles: false, cancelable: false, detail: undefined };
      const evt = document.createEvent('CustomEvent');
      evt.initCustomEvent(type, Boolean(p.bubbles), Boolean(p.cancelable), p.detail);
      return evt as CustomEvent<T>;
    };
    if (w.Event) {
      CustomEventPolyfill.prototype = w.Event.prototype;
    }
    w.CustomEvent = CustomEventPolyfill as unknown as typeof CustomEvent;
  }

  // 5. Element.prototype.matches & Element.prototype.closest guard
  if (typeof Element !== 'undefined') {
    const proto = Element.prototype as Element & {
      webkitMatchesSelector?: (s: string) => boolean;
    };
    if (!proto.matches && proto.webkitMatchesSelector) {
      proto.matches = proto.webkitMatchesSelector;
    }
    if (!proto.closest) {
      proto.closest = function (s: string) {
        // eslint-disable-next-line @typescript-eslint/no-this-alias
        let el: Element | null = this;
        while (el && el.nodeType === 1) {
          if (el.matches(s)) return el;
          el = el.parentElement;
        }
        return null;
      };
    }
  }

  // 6. NodeList.prototype.forEach polyfill (missing on iOS 9.3.5)
  if (typeof NodeList !== 'undefined' && !NodeList.prototype.forEach) {
    (NodeList.prototype as unknown as { forEach: typeof Array.prototype.forEach }).forEach =
      Array.prototype.forEach;
  }

  if (!isLegacyDevice()) return;

  document.documentElement.classList.add('legacy-device');

  // Dynamically load legacy.css ONLY on older devices
  if (!document.getElementById('rlw-legacy-css')) {
    const link = document.createElement('link');
    link.id = 'rlw-legacy-css';
    link.rel = 'stylesheet';
    link.href = './legacy.css?v=3';
    document.head.appendChild(link);
  }
}
