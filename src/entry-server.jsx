/* eslint-disable react-refresh/only-export-components -- file khusus build, bukan komponen UI */
// Dipakai hanya saat build untuk membuat HTML jadi per halaman (lihat scripts/prerender.mjs)
import { renderToString } from 'react-dom/server';
import App from './App.jsx';
import { headTags, ROUTES, SITE_URL } from './seo.js';

export { ROUTES, SITE_URL };

export function render(niche) {
  return {
    html: renderToString(<App niche={niche || null} />),
    head: headTags(niche || null),
  };
}
