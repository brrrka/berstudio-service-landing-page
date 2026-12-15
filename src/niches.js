// Halaman per kategori untuk iklan: berstudio-landing/<slug>
// Setiap iklan Meta diarahkan ke halaman yang sesuai dengan audiensnya.
export const NICHES = {
  'landing-page': {
    label: 'Landing Page',
    title: 'Jasa Landing Page untuk Jualan & Iklan',
    headline: 'Landing Page yang Mengubah Pengunjung Iklan',
    highlight: 'Jadi Chat WhatsApp & Pembeli',
    subtitle: 'Satu halaman yang fokus menjual: cocok untuk produk, jasa, atau promo yang Anda iklankan di Instagram, Facebook dan TikTok.',
    priceFrom: 'Rp 800 ribu',
  },
  'company-profile': {
    label: 'Company Profile',
    title: 'Jasa Website Company Profile',
    headline: 'Website Company Profile yang Membuat Bisnis Anda',
    highlight: 'Terlihat Kredibel di Mata Klien',
    subtitle: 'Tampilkan layanan, portfolio dan kontak usaha Anda secara profesional, lengkap dengan panel admin untuk update konten sendiri.',
    priceFrom: 'Rp 1 juta',
  },
  'toko-online': {
    label: 'Toko Online',
    title: 'Jasa Pembuatan Toko Online',
    headline: 'Punya Toko Online Sendiri,',
    highlight: 'Tanpa Potongan Marketplace',
    subtitle: 'Katalog produk, keranjang, dan checkout langsung ke WhatsApp Anda. Pelanggan belanja di toko Anda sendiri, bukan di toko sebelah.',
    priceFrom: 'Rp 1,5 juta',
  },
  'event-seminar': {
    label: 'Event & Seminar',
    title: 'Jasa Website Event & Seminar',
    headline: 'Website Event dengan Pendaftaran Online',
    highlight: 'yang Memudahkan Panitia & Peserta',
    subtitle: 'Halaman event, pendaftaran, bukti pembayaran, hingga sertifikat digital. Panitia tidak perlu lagi rekap manual dari Google Form.',
    priceFrom: 'Rp 1 juta',
  },
};

export function nicheFromPath(pathname) {
  const slug = pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
  return NICHES[slug] ? slug : null;
}
