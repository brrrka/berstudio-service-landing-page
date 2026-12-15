// Meta Pixel + WhatsApp helpers.
// Isi VITE_META_PIXEL_ID di .env (lokal) dan di Vercel → Settings → Environment Variables.
const PIXEL_ID = import.meta.env.VITE_META_PIXEL_ID;

export const WA_NUMBER = '6289517839374';
export const EMAIL = 'halo@berstudio.id';

export function initPixel() {
  if (!PIXEL_ID || window.fbq) return;
  !function (f, b, e, v, n, t, s) {
    if (f.fbq) return; n = f.fbq = function () {
      n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments)
    };
    if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0';
    n.queue = []; t = b.createElement(e); t.async = !0;
    t.src = v; s = b.getElementsByTagName(e)[0];
    s.parentNode.insertBefore(t, s)
  }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
  window.fbq('init', PIXEL_ID);
  window.fbq('track', 'PageView');
}

export function track(event, params = {}) {
  if (typeof window !== 'undefined' && window.fbq) {
    window.fbq('track', event, params);
  }
}

export function waLink(text) {
  return `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`;
}

// UTM / fbclid dari URL iklan, disimpan bersama lead agar tahu iklan mana yang menghasilkan.
export function getAdSource() {
  const params = new URLSearchParams(window.location.search);
  const keys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'fbclid'];
  return Object.fromEntries(keys.filter((k) => params.get(k)).map((k) => [k, params.get(k)]));
}
