// SEO: judul, deskripsi, dan data terstruktur per halaman.
// Dipakai saat build (scripts/prerender.mjs) dan oleh App untuk document.title.
import { NICHES } from './niches.js';
import { WA_NUMBER, EMAIL } from './tracking.js';

export const SITE_URL = 'https://jasa.berstudio.id';
export const OG_IMAGE = `${SITE_URL}/og-image.jpg`;

// Area layanan: Tangsel & Tangerang dulu, lalu Jabodetabek
export const AREAS = [
  'Tangerang Selatan',
  'Tangerang',
  'Jakarta',
  'Depok',
  'Bogor',
  'Bekasi',
];

// Harga mulai per kategori (angka), untuk data terstruktur Google
const PRICE_FROM = {
  'landing-page': 800000,
  'company-profile': 1000000,
  'toko-online': 1500000,
  'event-seminar': 1000000,
};

const HOME = {
  title: 'Jasa Pembuatan Website Tangerang Selatan & Jabodetabek | BerStudio',
  description:
    'Jasa pembuatan website untuk UMKM di Tangsel, Tangerang & Jabodetabek. Mulai Rp 800 ribu, selesai 1-2 minggu, gratis mockup sebelum bayar. Bisa meetup langsung.',
  ogTitle: 'BerStudio - Jasa Pembuatan Website untuk UMKM di Tangsel & Jabodetabek',
};

export const ROUTES = ['', ...Object.keys(NICHES)];

export function pageMeta(niche) {
  const info = niche ? NICHES[niche] : null;
  if (!info) {
    return { ...HOME, path: '/', url: `${SITE_URL}/` };
  }
  return {
    title: `${info.title} Tangerang Selatan | BerStudio`,
    description: `${info.subtitle.replace(/\.$/, '')}. Mulai ${info.priceFrom}, untuk bisnis di Tangsel & Jabodetabek.`.slice(0, 165),
    ogTitle: `${info.title} | BerStudio`,
    path: `/${niche}`,
    url: `${SITE_URL}/${niche}`,
  };
}

const business = {
  '@type': 'ProfessionalService',
  '@id': `${SITE_URL}/#business`,
  name: 'BerStudio',
  url: `${SITE_URL}/`,
  logo: `${SITE_URL}/icon-512.png`,
  image: OG_IMAGE,
  description: HOME.description,
  telephone: `+${WA_NUMBER}`,
  email: EMAIL,
  priceRange: 'Rp 800.000 - Rp 7.500.000',
  currenciesAccepted: 'IDR',
  address: {
    '@type': 'PostalAddress',
    addressLocality: 'Tangerang Selatan',
    addressRegion: 'Banten',
    addressCountry: 'ID',
  },
  areaServed: AREAS.map((name) => ({ '@type': 'City', name })),
  knowsLanguage: 'id',
  makesOffer: Object.entries(NICHES).map(([slug, n]) => ({
    '@type': 'Offer',
    url: `${SITE_URL}/${slug}`,
    priceCurrency: 'IDR',
    price: PRICE_FROM[slug],
    itemOffered: { '@type': 'Service', name: n.title },
  })),
};

export function structuredData(niche) {
  const meta = pageMeta(niche);
  const graph = [
    business,
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      url: `${SITE_URL}/`,
      name: 'BerStudio',
      inLanguage: 'id-ID',
      publisher: { '@id': `${SITE_URL}/#business` },
    },
  ];
  if (niche && NICHES[niche]) {
    graph.push({
      '@type': 'Service',
      '@id': `${meta.url}#service`,
      name: NICHES[niche].title,
      description: NICHES[niche].subtitle,
      url: meta.url,
      serviceType: NICHES[niche].label,
      provider: { '@id': `${SITE_URL}/#business` },
      areaServed: AREAS.map((name) => ({ '@type': 'City', name })),
      offers: {
        '@type': 'Offer',
        priceCurrency: 'IDR',
        price: PRICE_FROM[niche],
        url: meta.url,
      },
    });
  }
  return { '@context': 'https://schema.org', '@graph': graph };
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Tag <head> khusus halaman (menggantikan blok seo:start ... seo:end di index.html)
export function headTags(niche) {
  const m = pageMeta(niche);
  const json = JSON.stringify(structuredData(niche)).replace(/</g, '\\u003c');
  return [
    `<title>${esc(m.title)}</title>`,
    `<meta name="description" content="${esc(m.description)}" />`,
    `<link rel="canonical" href="${m.url}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:locale" content="id_ID" />`,
    `<meta property="og:site_name" content="BerStudio" />`,
    `<meta property="og:url" content="${m.url}" />`,
    `<meta property="og:title" content="${esc(m.ogTitle)}" />`,
    `<meta property="og:description" content="${esc(m.description)}" />`,
    `<meta property="og:image" content="${OG_IMAGE}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="geo.region" content="ID-BT" />`,
    `<meta name="geo.placename" content="Tangerang Selatan" />`,
    `<script type="application/ld+json">${json}</script>`,
  ].join('\n    ');
}
