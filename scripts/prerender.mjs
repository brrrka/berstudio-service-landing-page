// Membuat HTML jadi untuk setiap halaman setelah `vite build`, supaya Google,
// WhatsApp, dan Facebook langsung melihat isi, judul, dan preview yang benar
// tanpa perlu menjalankan JavaScript. Juga membuat sitemap.xml.
import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const ssrDir = path.join(root, 'dist-ssr');

const { render, ROUTES, SITE_URL } = await import(path.join(ssrDir, 'entry-server.js'));

const template = await readFile(path.join(dist, 'index.html'), 'utf8');
if (!template.includes('<!--app-html-->') || !/<!--seo:start-->[\s\S]*<!--seo:end-->/.test(template)) {
  throw new Error('index.html tidak punya penanda <!--app-html--> / <!--seo:start-->');
}

for (const route of ROUTES) {
  const { html, head } = render(route);
  const page = template
    .replace(/<!--seo:start-->[\s\S]*<!--seo:end-->/, head)
    .replace('<!--app-html-->', html);
  const outDir = route ? path.join(dist, route) : dist;
  await mkdir(outDir, { recursive: true });
  await writeFile(path.join(outDir, 'index.html'), page);
  console.log(`prerender: /${route}  (${(page.length / 1024).toFixed(0)} KB)`);
}

const today = new Date().toISOString().slice(0, 10);
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${ROUTES.map((r) => `  <url><loc>${SITE_URL}/${r}</loc><lastmod>${today}</lastmod><priority>${r ? '0.8' : '1.0'}</priority></url>`).join('\n')}
</urlset>
`;
await writeFile(path.join(dist, 'sitemap.xml'), sitemap);
console.log('prerender: sitemap.xml');

await rm(ssrDir, { recursive: true, force: true });
