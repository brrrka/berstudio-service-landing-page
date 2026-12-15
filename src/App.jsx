import React, { useState, useEffect, useRef } from 'react';
import { track, waLink, getAdSource, EMAIL } from './tracking';
import { fetchStudio, submitLead, assetUrl, promoEnd } from './api';
import { NICHES } from './niches';
import { pageMeta } from './seo';

// Isolated counter component - always animate on mount
const IsolatedCounter = ({ end, duration = 2000, prefix = "", suffix = "" }) => {
  const [count, setCount] = React.useState(0);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      let startTime = null;
      const startCount = 0;

      const animate = (timestamp) => {
        if (!startTime) startTime = timestamp;
        const progress = timestamp - startTime;
        const percentage = Math.min(progress / duration, 1);

        const easeOutCubic = 1 - Math.pow(1 - percentage, 3);
        const currentCount = Math.floor(startCount + (end - startCount) * easeOutCubic);

        setCount(currentCount);

        if (percentage < 1) {
          requestAnimationFrame(animate);
        }
      };

      requestAnimationFrame(animate);
    }, 500);

    return () => clearTimeout(timer);
  }, []); // No dependencies - only run once on mount

  return <span>{prefix}{count}{suffix}</span>;
};


// Data constants
// Cadangan kalau API belum diisi / tidak bisa dihubungi. Data utama dikelola di berstudio.id/admin → BerStudio.
const FALLBACK_PROJECTS = [
  {
    id: 1,
    title: "Himatekom Website",
    categories: ["company-profile"],
    description: "Website resmi Himpunan Mahasiswa Teknik Komputer dengan sistem informasi mahasiswa, berita, galeri, aspirasi dan event",
    image: "/assets/projects/himatekom2.webp",
    tags: ["Laravel", "MySQL", "Tailwind CSS", "JavaScript"],
    demoUrl: "https://himatekom.com"
  },
  {
    id: 2,
    title: "SIMSAPRAS UNAND",
    categories: ["company-profile"],
    description: "Sistem Informasi Peminjaman Sarana Prasarana Universitas Andalas untuk memudahkan proses peminjaman gedung, ruangan dan fasilitas secara online. Website ini resmi digunakan oleh instansi saat ini",
    image: "/assets/projects/simsapras.webp",
    tags: ["Laravel", "MySQL", "Tailwind CSS", "JavaScript"],
    demoUrl: "https://simsapras.unand.ac.id"
  },
  {
    id: 3,
    title: "Nagari Pematang Panjang",
    categories: ["company-profile"],
    description: "Portal informasi digital untuk Nagari Pematang Panjang dengan fitur informasi nagari, galeri, berita, peta, pelayanan publik dan informasi daerah",
    image: "/assets/projects/pematangpanjang.webp",
    tags: ["Laravel", "MySQL", "Tailwind CSS"],
    demoUrl: "https://nagaripematangpanjang.com"
  },
  {
    id: 4,
    title: "Digikom FTI Unand",
    categories: ["company-profile"],
    description: "Website Resmi Laboratorium Sistem Digital dan Arsitektur Komputer Fakultas Teknologi Informasi Universitas Andalas untuk membantu praktikum, peminjaman, publikasi dan informasi akademik",
    image: "/assets/projects/digikom.webp",
    tags: ["Laravel", "MySQL", "Tailwind CSS"],
    demoUrl: "https://digikom.fti.unand.ac.id"
  },
  {
    id: 5,
    title: "OR Neotelemetri 14",
    categories: ["event-seminar", "landing-page"],
    description: "Website Open Recruitment UKM Neotelemetri UNAND yang ke-14 dengan sistem pendaftaran dan ujian secara online",
    image: "/assets/projects/or-neotelemetri.webp",
    tags: ["React", "Laravel", "MySQL", "Tailwind CSS"],
    demoUrl: "https://or.neotelemetri.id"
  },
  {
    id: 6,
    title: "Desa Silungkang Oso",
    categories: ["company-profile"],
    description: "Website resmi Desa Silungkang Oso dengan fitur informasi nagari, galeri, berita, peta, pelayanan publik dan informasi daerah",
    image: "/assets/projects/silungkangoso.webp",
    tags: ["React", "Laravel", "MySQL", "Tailwind CSS"],
    demoUrl: null // TODO: isi URL website Desa Silungkang Oso
  }
];

// Cadangan promo kalau API tidak bisa dihubungi. endsAt null = sampai akhir bulan berjalan.
const FALLBACK_PROMO = { discount: "Diskon 10%", freebie: "Gratis Mockup Desain", endsAt: null };

const COMPARISON = [
  { aspect: "Kesan di mata pembeli", social: "Seperti akun jualan biasa", marketplace: "Toko Anda tenggelam di antara ribuan toko", website: "Brand sendiri, terlihat serius & terpercaya" },
  { aspect: "Potongan per transaksi", social: "Tidak ada", marketplace: "Ada biaya admin & layanan per pesanan", website: "Tidak ada, pembayaran langsung ke Anda" },
  { aspect: "Muncul di Google", social: "Jarang", marketplace: "Yang muncul nama marketplace-nya", website: "Bisa dioptimasi dengan nama bisnis Anda" },
  { aspect: "Data & kontak pelanggan", social: "Tersebar di DM", marketplace: "Milik marketplace", website: "Milik Anda sepenuhnya" },
  { aspect: "Bergantung aturan platform", social: "Ya, algoritma & akun bisa dibatasi", marketplace: "Ya, aturan & biaya bisa berubah", website: "Tidak, Anda yang pegang kendali" },
  { aspect: "Cocok untuk iklan", social: "Pembeli harus scroll feed dulu", marketplace: "Pembeli bisa melirik toko lain", website: "Halaman fokus ke satu tujuan: closing" },
];

const pad = (n) => String(n).padStart(2, '0');

// Hitung mundur ke akhir promo (tanggal diatur dari admin)
const Countdown = ({ to, className = "" }) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const diff = Math.max(0, to.getTime() - now);
  const d = Math.floor(diff / 86400000);
  const h = Math.floor(diff / 3600000) % 24;
  const m = Math.floor(diff / 60000) % 60;
  const sec = Math.floor(diff / 1000) % 60;
  const box = (v, label) => (
    <span className="inline-flex flex-col items-center min-w-[3rem]">
      <span className="text-xl sm:text-2xl font-bold tabular-nums">{pad(v)}</span>
      <span className="text-[10px] uppercase tracking-wider opacity-80">{label}</span>
    </span>
  );
  return (
    <span className={`inline-flex gap-2 ${className}`} aria-label="Sisa waktu promo">
      {box(d, 'hari')}{box(h, 'jam')}{box(m, 'menit')}{box(sec, 'detik')}
    </span>
  );
};

// Cadangan daftar klien. Logo diupload lewat berstudio.id/admin → BerStudio → Klien.
const FALLBACK_CLIENTS = [
  "Universitas Andalas",
  "FTI Unand",
  "Nagari Pematang Panjang",
  "Desa Silungkang Oso",
  "Himatekom",
  "UKM Neotelemetri"
].map((name, i) => ({ id: `c${i}`, name, logo: null }));

const CATEGORY_LABELS = {
  'landing-page': 'Landing Page',
  'company-profile': 'Company Profile',
  'toko-online': 'Toko Online',
  'event-seminar': 'Event & Seminar'
};

const hostOf = (url) => {
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; }
};

// Pita berjalan tanpa ujung. Item digandakan 2x; CSS menggeser -50% lalu mengulang (lihat .marquee di index.css).
const Marquee = ({ items, renderItem, secondsPerItem = 4, className = "" }) => (
  <div className={`marquee ${className}`}>
    <div className="marquee-track" style={{ '--marquee-duration': `${Math.max(20, items.length * secondsPerItem)}s` }}>
      {[0, 1].map((copy) => (
        <div key={copy} className="flex shrink-0" aria-hidden={copy === 1 ? 'true' : undefined}>
          {items.map((item) => renderItem(item, copy))}
        </div>
      ))}
    </div>
  </div>
);

// Logo klien: abu-abu, saat disorot kembali berwarna dan namanya muncul
const ClientLogo = ({ client }) => (
  <div className="group relative flex items-center justify-center h-20 px-8 md:px-10" tabIndex={0}>
    {client.logo ? (
      <img
        src={assetUrl(client.logo)}
        alt={client.name}
        loading="lazy"
        className="max-h-12 md:max-h-14 max-w-[140px] w-auto object-contain grayscale opacity-60 transition duration-300 group-hover:grayscale-0 group-hover:opacity-100 group-hover:scale-110 group-focus:grayscale-0 group-focus:opacity-100"
      />
    ) : (
      <span className="text-lg md:text-xl font-bold text-gray-400 whitespace-nowrap transition duration-300 group-hover:text-indigo-600 group-hover:scale-110">
        {client.name}
      </span>
    )}
    {client.logo && (
      <span className="pointer-events-none absolute -bottom-3 left-1/2 -translate-x-1/2 translate-y-1 whitespace-nowrap rounded-full bg-gray-900 px-3 py-1 text-xs font-semibold text-white opacity-0 scale-90 shadow-lg transition duration-200 group-hover:opacity-100 group-hover:translate-y-0 group-hover:scale-100 group-focus:opacity-100">
        {client.name}
      </span>
    )}
  </div>
);

const PROCESS_STEPS = [
  {
    title: "Konsultasi",
    tag: "Gratis",
    you: "Chat WhatsApp, ceritakan bisnis Anda",
    us: "Rekomendasikan paket & fitur yang pas",
    icon: "M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z",
    color: "from-green-400 to-emerald-600"
  },
  {
    title: "Mockup Desain",
    tag: "Gratis",
    you: "Lihat rancangannya & beri masukan",
    us: "Buat desain tampilan halaman utama",
    icon: "M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z",
    color: "from-yellow-300 to-orange-500"
  },
  {
    title: "Pengerjaan",
    tag: "1-2 minggu",
    you: "Bayar DP 50%, kirim logo & foto produk",
    us: "Bangun website + revisi sesuai paket",
    icon: "M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4",
    color: "from-pink-400 to-fuchsia-600"
  },
  {
    title: "Website Live",
    tag: "Garansi",
    you: "Cek hasilnya, lalu pelunasan 50%",
    us: "Online-kan website + video panduan",
    icon: "M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z",
    color: "from-sky-400 to-indigo-600"
  }
];

const TestimonialCard = ({ testimonial }) => (
  <figure
    className="relative flex flex-col w-full bg-white p-8 rounded-2xl shadow-sm border border-gray-100 hover:shadow-lg hover:-translate-y-1 transition-all duration-300"
  >
    <svg className="absolute top-6 right-6 w-10 h-10 text-indigo-100" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M14.017 21v-7.391c0-5.704 3.731-9.57 8.983-10.609l.995 2.151c-2.432.917-3.995 3.638-3.995 5.849h4v10h-9.983zm-14.017 0v-7.391c0-5.704 3.748-9.57 9-10.609l.996 2.151c-2.433.917-3.996 3.638-3.996 5.849h3.983v10h-9.983z" />
    </svg>
    <div className="flex gap-0.5 text-yellow-400 text-lg mb-4" aria-label={`Rating ${testimonial.rating || 5} dari 5`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <span key={i} className={i < (testimonial.rating || 5) ? '' : 'text-gray-200'}>★</span>
      ))}
    </div>
    <blockquote className="flex-1 text-gray-700 leading-relaxed mb-6 whitespace-pre-line">
      “{testimonial.quote}”
    </blockquote>
    <figcaption className="flex items-center gap-3 pt-5 border-t border-gray-100">
      {testimonial.avatar ? (
        <img src={assetUrl(testimonial.avatar)} alt={testimonial.name} loading="lazy" className="w-12 h-12 rounded-full object-cover" />
      ) : (
        <span className="w-12 h-12 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-white font-bold flex items-center justify-center" aria-hidden="true">
          {testimonial.name.replace(/^(dr|drg|ir|h)\.?\s+/i, '').split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase()}
        </span>
      )}
      <div>
        <div className="font-semibold text-gray-900">{testimonial.name}</div>
        <div className="text-sm text-gray-500">{testimonial.role}</div>
      </div>
    </figcaption>
  </figure>
);

// Testimoni CONTOH untuk melihat tampilan saat development (npm run dev).
// Tidak ikut ke build produksi; testimoni asli diisi lewat berstudio.id/admin → BerStudio.
const DEMO_TESTIMONIALS = import.meta.env.DEV ? [
  { id: 'demo-1', name: "Rina Kusuma", role: "Pemilik Kue Rina, Padang", rating: 5, quote: "Dulu pesanan cuma dari DM Instagram dan sering kelewat. Sekarang pelanggan pilih kue di website, langsung masuk WhatsApp dengan rincian lengkap." },
  { id: 'demo-2', name: "Andi Pratama", role: "Owner Barbershop Gentleman", rating: 5, quote: "Prosesnya jelas dari awal. Dikasih lihat desainnya dulu sebelum bayar, revisinya cepat, dan sekarang pelanggan bisa lihat daftar harga sebelum datang." },
  { id: 'demo-3', name: "dr. Sari Wulandari", role: "Klinik Gigi Senyum Sehat", rating: 4, quote: "Website kliniknya rapi dan mudah dibuka di HP. Pasien baru jadi lebih yakin karena bisa lihat layanan, dokter, dan jadwal praktik." },
  { id: 'demo-4', name: "Fajar Ramadhan", role: "Panitia Seminar Nasional Teknologi", rating: 5, quote: "Pendaftaran 400 peserta jadi jauh lebih rapi. Tidak perlu rekap Google Form manual lagi, sertifikat juga otomatis terkirim." },
  { id: 'demo-5', name: "Melati Hasanah", role: "Owner Melati Hijab Store", rating: 5, quote: "Pelanggan dari iklan Instagram sekarang langsung lihat katalog lengkap di website. Chat yang masuk ke WhatsApp jadi lebih siap beli." },
  { id: 'demo-6', name: "Budi Santika", role: "CV Santika Konstruksi", rating: 5, quote: "Company profile-nya bikin perusahaan kami terlihat jauh lebih kredibel waktu ikut tender. Admin panelnya juga gampang dipakai." }
] : [];


const PACKAGES = {
  'landing-page': [
    {
      name: "Starter",
      price: "Rp 800.000",
      isRecommended: false,
      note: "Cocok untuk kamu yang baru mulai merintis bisnis dan ingin langsung tampil secara online",
      features: [
        "1 Halaman Landing Page (3-5 section)",
        "Tampilan Responsive untuk mobile & desktop",
        "Free Domain (.com)",
        "Hosting 3 bulan",
        "Contact form sederhana",
        "Loading speed optimal",
        "1x Revisi Gratis",
        "1 bulan support & maintenance",
        "Video Panduan Penggunaan Website"
      ]
    },
    {
      name: "Premium",
      price: "Rp 1.500.000",
      isRecommended: true,
      note: "Ideal untuk bisnis kamu yang ingin tampil lebih profesional",
      features: [
        "Semua yang ada di Paket Starter, plus:",
        "1-3 Halaman Tambahan",
        "Landing page dengan desain visual yang lebih kompleks",
        "Animasi & interaktivitas halaman",
        "Hosting 6 bulan",
        "Social media integration",
        "3x Revisi Gratis",
        "Basic SEO optimization",
        "3 bulan support & maintenance"
      ]
    },
    {
      name: "Pro",
      price: "Rp 2.500.000",
      isRecommended: false,
      note: "Sempurna untuk bisnis yang ingin tampil beda dan siap bersaing di pasar digital, serta ingin fitur jauh lebih lengkap",
      features: [
        "Semua yang ada di Paket Premium, plus:",
        "4-6 Halaman Tambahan",
        "Request fitur custom (chat, testimonial, dll)",
        "Blog integration (Opsional)",
        "1 Email Bisnis Profesional",
        "Speed optimization",
        "Advanced SEO optimization",
        "5x Revisi Gratis",
        "6 bulan support & maintenance"
      ]
    }
  ],
  'company-profile': [
    {
      name: "Basic",
      price: "Rp 1.000.000",
      isRecommended: false,
      note: "Cocok untuk yang baru merintis atau perusahaan kecil yang butuh web profesional",
      features: [
        "1-3 Halaman Company Profile (Home, About, Contact)",
        "Tampilan Responsive untuk mobile & desktop",
        "Free Domain (.com)",
        "Hosting 3 bulan",
        "Contact form sederhana",
        "Loading speed optimal",
        "1x Revisi Gratis",
        "1 bulan support & maintenance",
        "Video Panduan Penggunaan Website"
      ]
    },
    {
      name: "Business",
      price: "Rp 2.000.000",
      isRecommended: true,
      note: "Best choice untuk perusahaan menengah yang ingin melakukan ekspansi secara digital",
      features: [
        "Semua yang ada di Paket Basic, plus:",
        "5-7 Halaman Company Profile",
        "Team & portfolio showcase",
        "Admin panel untuk update konten",
        "Multi-language support",
        "Social media integration",
        "Animasi & interaktivitas halaman",
        "Hosting 6 bulan",
        "Basic SEO optimization",
        "3x Revisi Gratis",
        "3 bulan support & maintenance"
      ]
    },
    {
      name: "Enterprise",
      price: "Rp 4.000.000",
      isRecommended: false,
      note: "Untuk korporasi yang butuh solusi web kompleks dan ingin tampil profesional, punya fitur lengkap dan ingin scale up",
      features: [
        "Semua yang ada di Paket Business, plus:",
        "8-15 Halaman Company Profile",
        "Request fitur tambahan (Blog, Project, Announcement, Post, dll)",
        "Admin dashboard lengkap",
        "1 Email Bisnis Profesional",
        "Speed optimization",
        "Advanced SEO optimization",
        "5x Revisi Gratis",
        "6 bulan support & maintenance"
      ]
    }
  ],
  'toko-online': [
    {
      name: "Startup",
      price: "Rp 1.500.000",
      isRecommended: false,
      note: "Cocok untuk yang baru mau jualan online dan butuh website e-commerce sederhana",
      features: [
        "1 Halaman Landing Page dan Katalog Produk",
        "Tampilan Responsive untuk mobile & desktop",
        "Free Domain (.com)",
        "Hosting 3 bulan",
        "Contact form sederhana",
        "Loading speed optimal",
        "1x Revisi Gratis",
        "Tombol Beli Sekarang → Direct ke WhatsApp atau Link lainnya",
        "Section Testimoni, FAQ dan Promo",
        "1 bulan support & maintenance",
        "Video Panduan Penggunaan Website"
      ]
    },
    {
      name: "Growth",
      price: "Rp 4.500.000",
      isRecommended: true,
      note: "Perfect untuk bisnis yang siap scale up penjualan melalui website e-commerce profesional",
      features: [
        "Semua yang ada di Paket Startup, plus:",
        "3-8 Halaman Katalog Produk",
        "Hosting 6 bulan",
        "E-commerce dengan unlimited produk dinamis",
        "Fitur Search dan Filter produk",
        "Fitur 'Tambah ke Keranjang' & Checkout via WhatsApp",
        "Admin panel untuk manajemen produk, order & customer",
        "Advanced inventory & reporting",
        "Promo & discount system",
        "Affiliate program setup",
        "Email marketing integration",
        "Basic SEO optimization",
        "3x Revisi Gratis",
        "3 bulan support & maintenance"
      ]
    },
    {
      name: "Scale",
      price: "Rp 7.500.000",
      isRecommended: false,
      note: "Untuk bisnis besar yang butuh marketplace sendiri dengan fitur e-commerce lengkap dan sistem pembayaran yang terotomatisasi. Cocok untuk brand yang ingin serius mengembangkan bisnis online.",
      features: [
        "Semua yang ada di Paket Growth, plus:",
        "Sistem Akun dan Keranjang Belanja untuk Customer",
        "Integrasi dengan Payment Gateway (Midtrans, Xendit, dll)",
        "Metode Pembayaran Lengkap (Transfer, E-Wallet, Kartu Kredit)",
        "Admin dashboard lengkap untuk manajemen produk, order, diskon, customer, laporan & analytics",
        "Checkout Otomatis dengan Notifikasi Email",
        "Perhitungan Ongkir Otomatis",
        "Advanced SEO optimization",
        "5x Revisi Gratis",
        "6 bulan support & maintenance"
      ]
    }
  ],
  'event-seminar': [
    {
      name: "Event Basic",
      price: "Rp 1.000.000",
      isRecommended: false,
      note: "Cocok untuk branding event sederhana seperti seminar, workshop, meetup, dll",
      features: [
        "1 Halaman Landing Page Event",
        "Tampilan Responsive untuk mobile & desktop",
        "Free Domain (.com)",
        "Hosting 3 bulan",
        "Contact form sederhana",
        "Loading speed optimal",
        "1x Revisi Gratis",
        "1 bulan support & maintenance",
        "Full Support Selama Event"
      ]
    },
    {
      name: "Event Pro",
      price: "Rp 4.500.000",
      isRecommended: true,
      note: "Ideal untuk event profesional dengan kebutuhan fitur lengkap seperti pendaftaran, check-in, live streaming, dll",
      features: [
        "Semua yang ada di Paket Event Basic, plus:",
        "3-8 Halaman Landing Page Event",
        "Hosting 6 bulan",
        "Sistem Pendaftaran Online & Bukti Pembayaran secara Digital ",
        "Fitur Live Streaming dan Check-in Peserta",
        "Sistem Manajemen Peserta",
        "Sertifikat Digital Otomatis",
        "Admin dashboard lengkap",
        "Basic SEO optimization",
        "3x Revisi Gratis",
        "3 bulan support & maintenance",
        "Full Support Selama Event"
      ]
    },
    {
      name: "Event Enterprise",
      price: "Rp 7.000.000",
      isRecommended: false,
      note: "Untuk event besar dan kompleks seperti konferensi, festival, pameran, dengan kebutuhan fitur sangat lengkap dan kustomisasi tinggi",
      features: [
        "Semua yang ada di Paket Event Pro, plus:",
        "Sistem Pendaftaran Online & Pembayaran Terintegrasi dengan Payment Gateway (Midtrans, Xendit, dll)",
        "Request fitur tambahan (Tiket, Sponsorship, Kalendar, Badge, Paket, dll)",
        "Sistem Manajemen Peserta Lanjutan (Check-in, Badge, dll)",
        "Fitur Interaktif (Q&A, Polling, Networking, dll)",
        "Advanced SEO optimization",
        "5x Revisi Gratis",
        "6 bulan support & maintenance",
        "Full Support Selama Event"
      ]
    }
  ]
};

const FAQ_DATA = [
  {
    question: "Berapa lama waktu pengerjaan website?",
    answer: "Umumnya 1-2 minggu, dihitung setelah mockup disetujui dan materi (logo, foto, teks) sudah lengkap. Kalau ada fitur custom yang kompleks, estimasi waktunya kami sampaikan di awal sebelum Anda membayar DP."
  },
  {
    question: "Apakah website yang dibuat responsive dan SEO-friendly?",
    answer: "Ya, semua website yang kami buat 100% responsive (mobile-first design) dan sudah dioptimasi untuk SEO. Termasuk meta tags, structured data, sitemap, dan optimasi kecepatan loading."
  },
  {
    question: "Apakah saya bisa request fitur khusus yang tidak ada di paket?",
    answer: "Tentu! Kami fleksibel dengan kebutuhan custom. Kita bisa diskusikan kebutuhan spesifik Anda dan kami akan berikan quotation yang sesuai dengan fitur yang diinginkan. Silahkan hubungi saya melalui kontak yang telah disediakan."
  },
  {
    question: "Saya gaptek, apa bisa mengelola websitenya sendiri?",
    answer: "Bisa banget! Kami berikan dokumentasi lengkap dan video tutorial cara mengelola website. Kami juga bisa adakan sesi training singkat agar Anda lebih paham."
  },
  {
    question: "Apakah bisa ketemu langsung untuk konsultasi?",
    answer: "Bisa. Kami berbasis di Tangerang Selatan, jadi untuk Tangsel dan sekitarnya kita bisa meetup langsung untuk diskusi kebutuhan dan presentasi mockup. Untuk area Jabodetabek lainnya, konsultasi bisa lewat WhatsApp atau video call, tanpa mengurangi layanan."
  },
  {
    question: "Apakah saya bisa lihat desainnya dulu sebelum bayar?",
    answer: "Bisa. Setelah konsultasi, kami buatkan mockup desain halaman utama secara gratis. Anda baru membayar DP 50% kalau sudah cocok dengan arah desainnya."
  },
  {
    question: "Bagaimana sistem pembayaran dan apakah ada jaminan?",
    answer: "Pembayaran bisa dilakukan bertahap: 50% di awal, 50% setelah website selesai. Kami memberikan garansi bug-fix selama 3 bulan dan support teknis sesuai paket yang dipilih."
  },
  {
    question: "Apakah website akan diberikan source code dan tutorial?",
    answer: "Ya, Anda akan mendapatkan source code lengkap, dokumentasi, dan tutorial cara maintenance dasar. Kami juga menyediakan training session jika diperlukan."
  },
  {
    question: "Teknologi apa yang digunakan untuk membangun website?",
    answer: "Kami menggunakan teknologi modern seperti Wordpress/React/Next.js untuk frontend, Node.js/Laravel untuk backend, dan database PostgreSQL/MySQL. Semua dipilih berdasarkan kebutuhan project Anda."
  },
  {
    question: "Apakah saya perlu menyediakan hosting dan domain sendiri?",
    answer: "Tidak perlu. Semua paket sudah termasuk domain .com dan hosting (3-6 bulan sesuai paket). Setelah masa hosting habis, kami bisa bantu perpanjang atau memindahkannya ke akun Anda."
  },
  {
    question: "Apakah bisa request desain khusus?",
    answer: "Tentu! Kami bisa bekerja dengan desain yang Anda sediakan atau membantu membuat desain sesuai brand identity Anda. Kita bisa diskusikan lebih lanjut mengenai kebutuhan desain Anda."
  }
];

const WaIcon = ({ className = "w-6 h-6" }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893A11.821 11.821 0 0020.885 3.488" />
  </svg>
);

export default function App({ niche = null }) {
  const LOGO_URL = "/assets/bersite.webp";
  const nicheInfo = niche ? NICHES[niche] : null;

  // Data dari berstudio.id (admin → BerStudio). Mulai dari cadangan supaya halaman langsung tampil.
  const [allProjects, setAllProjects] = useState(FALLBACK_PROJECTS);
  const [testimonials, setTestimonials] = useState([]);
  const [clients, setClients] = useState(FALLBACK_CLIENTS);
  const [promo, setPromo] = useState(FALLBACK_PROMO);

  useEffect(() => {
    fetchStudio()
      .then((data) => {
        if (!data) return;
        if (data.projects?.length) setAllProjects(data.projects);
        setTestimonials(data.testimonials || []);
        if (data.clients?.length) setClients(data.clients);
        setPromo(data.promo); // null = tidak ada promo aktif
      })
      .catch((err) => console.warn('BerStudio API tidak bisa dihubungi, memakai data cadangan:', err.message));
  }, []);

  useEffect(() => {
    document.title = pageMeta(niche).title;
  }, [niche]);

  // HTML halaman dibuat saat build (pre-render). Hal yang bergantung pada jam/tanggal
  // pengunjung baru dihitung setelah halaman tampil di browser, supaya tidak bentrok.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // Di halaman kategori, tampilkan portfolio kategori itu saja (kalau ada)
  const nicheProjects = niche ? allProjects.filter((p) => p.categories?.includes(niche)) : [];
  const PROJECTS = nicheProjects.length ? nicheProjects : allProjects;

  const usingDemoTestimonials = testimonials.length === 0 && DEMO_TESTIMONIALS.length > 0;
  const shownTestimonials = usingDemoTestimonials ? DEMO_TESTIMONIALS : testimonials;

  const promoDeadline = promo && mounted ? promoEnd(promo) : null;
  const promoUntil = promoDeadline
    ? new Date(promoDeadline.getTime() - 1).toLocaleDateString('id-ID', { day: 'numeric', month: 'long' })
    : '';
  const promoText = promo ? [promo.discount, promo.freebie].filter(Boolean).join(' + ') : '';

  // Showcase di "Tentang": berganti antar project yang punya screenshot
  const showcaseProjects = allProjects.filter((p) => p.image);
  const [showcaseIdx, setShowcaseIdx] = useState(0);
  useEffect(() => {
    if (showcaseProjects.length < 2) return;
    const t = setInterval(() => setShowcaseIdx((i) => (i + 1) % showcaseProjects.length), 4000);
    return () => clearInterval(t);
  }, [showcaseProjects.length]);
  const showcase = showcaseProjects[showcaseIdx % Math.max(1, showcaseProjects.length)];

  // Portfolio: satu baris yang digeser, tombol panah di desktop
  const projectsRowRef = useRef(null);
  const scrollProjects = (dir) => {
    const row = projectsRowRef.current;
    if (row) row.scrollBy({ left: dir * row.clientWidth * 0.9, behavior: 'smooth' });
  };
  // Perbandingan versi HP: pilih pembanding, satu baris per aspek
  const [compareWith, setCompareWith] = useState('social');

  const [formData, setFormData] = useState({
    name: '',
    whatsapp: '',
    projectType: nicheInfo ? nicheInfo.label : 'Landing Page',
    project: '',
    website: '' // honeypot anti-spam, disembunyikan dari manusia
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState(null);
  const [selectedNiche, setSelectedNiche] = useState(niche || 'landing-page');
  const [openFaq, setOpenFaq] = useState(null);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [activeSection, setActiveSection] = useState('about');
  const [isClickScrolling, setIsClickScrolling] = useState(false);

  // Scroll handling and active section detection
  useEffect(() => {
    let ticking = false;

    const handleScroll = () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          setShowScrollTop(window.scrollY > 300);

          // Skip scroll detection if user just clicked a navbar item
          if (isClickScrolling) {
            ticking = false;
            return;
          }

          // Get all sections
          const sections = ['about', 'projects', 'services', 'contact', 'faq'];
          const scrollPosition = window.scrollY + 200; // Fixed offset

          let currentSection = 'about'; // Default section

          // Find which section is currently in view
          sections.forEach(sectionId => {
            const section = document.getElementById(sectionId);
            if (section) {
              const sectionTop = section.offsetTop;

              // Check if we've scrolled past this section
              if (scrollPosition >= sectionTop - 100) {
                currentSection = sectionId;
              }
            }
          });

          setActiveSection(currentSection);
          ticking = false;
        });
        ticking = true;
      }
    };

    // Initial call to set active section on page load
    setTimeout(handleScroll, 100); // Delay to ensure DOM is ready

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isClickScrolling]);

  const scrollToSection = (sectionId) => {
    const element = document.getElementById(sectionId);
    if (element) {
      // Immediately set the active section
      setActiveSection(sectionId);

      // Set flag to prevent scroll listener from interfering
      setIsClickScrolling(true);

      // Start smooth scrolling
      element.scrollIntoView({ behavior: 'smooth' });

      // Reset the flag after scroll animation completes (typically 1-2 seconds)
      setTimeout(() => {
        setIsClickScrolling(false);
      }, 1500);
    }
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitStatus(null);

    try {
      await submitLead({
        name: formData.name,
        whatsapp: formData.whatsapp,
        projectType: formData.projectType,
        message: formData.project,
        website: formData.website,
        source: getAdSource(),
        page: niche || 'home'
      });

      track('Lead', { content_name: formData.projectType, content_category: niche || 'home' });
      setSubmitStatus('success');
      setFormData({ name: '', whatsapp: '', projectType: nicheInfo ? nicheInfo.label : 'Landing Page', project: '', website: '' });

      // Reset success message after 5 seconds
      setTimeout(() => {
        setSubmitStatus(null);
      }, 5000);

    } catch (error) {
      console.error('Gagal mengirim lead:', error);
      setSubmitStatus('error');

      // Reset error message after 5 seconds
      setTimeout(() => {
        setSubmitStatus(null);
      }, 5000);
    }

    setIsSubmitting(false);
  };

  // Klik ke WhatsApp = event "Contact" di Meta Pixel
  const handleWaClick = (placement, extra = {}) => {
    track('Contact', { content_name: placement, ...extra });
  };

  const DEFAULT_WA_TEXT = `Halo BerStudio, saya mau konsultasi gratis pembuatan website${nicheInfo ? ` ${nicheInfo.label.toLowerCase()}` : ''}${promo ? ` (promo ${promoText})` : ''}.`;

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };


  return (
    <div className="min-h-screen bg-white overflow-x-hidden pt-16 md:pt-20">
      {/* Navbar */}
      <nav className="fixed top-0 left-0 right-0 bg-white/95 backdrop-blur-sm border-b border-gray-100 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16 md:h-20">
            <a href="/" className="flex items-center space-x-2">
              <img
                src={LOGO_URL}
                alt="Logo BerStudio"
                width={113}
                height={128}
                className="w-8 md:w-10 h-auto"
              />
              <div className="text-xl md:text-3xl font-bold text-gray-900">
                Ber<span className="text-indigo-600">Studio</span>
              </div>
            </a>
            <div className="hidden md:flex space-x-6 lg:space-x-10">
              <button onClick={() => scrollToSection('about')} className={`text-sm lg:text-lg font-medium transition-colors ${activeSection === 'about' ? 'text-indigo-600 border-b-2 border-indigo-600 pb-1' : 'text-gray-700 hover:text-indigo-600'
                }`}>
                Tentang Kami
              </button>
              <button onClick={() => scrollToSection('projects')} className={`text-sm lg:text-lg font-medium transition-colors ${activeSection === 'projects' ? 'text-indigo-600 border-b-2 border-indigo-600 pb-1' : 'text-gray-700 hover:text-indigo-600'
                }`}>
                Portfolio
              </button>
              <button onClick={() => scrollToSection('services')} className={`text-sm lg:text-lg font-medium transition-colors ${activeSection === 'services' ? 'text-indigo-600 border-b-2 border-indigo-600 pb-1' : 'text-gray-700 hover:text-indigo-600'
                }`}>
                Paket Harga
              </button>
              <button onClick={() => scrollToSection('contact')} className={`text-sm lg:text-lg font-medium transition-colors ${activeSection === 'contact' ? 'text-indigo-600 border-b-2 border-indigo-600 pb-1' : 'text-gray-700 hover:text-indigo-600'
                }`}>
                Kontak
              </button>
              <button onClick={() => scrollToSection('faq')} className={`text-sm lg:text-lg font-medium transition-colors ${activeSection === 'faq' ? 'text-indigo-600 border-b-2 border-indigo-600 pb-1' : 'text-gray-700 hover:text-indigo-600'
                }`}>
                FAQ
              </button>
            </div>
            <a
              href={waLink(DEFAULT_WA_TEXT)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => handleWaClick('navbar')}
              className="bg-green-500 text-white px-4 md:px-6 py-2 md:py-3 rounded-lg text-sm md:text-base font-semibold hover:bg-green-600 transition-colors inline-flex items-center gap-2"
            >
              <WaIcon className="w-4 h-4 md:w-5 md:h-5" />
              Konsultasi Gratis
            </a>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative bg-gradient-to-r from-gray-900 via-indigo-900 to-purple-900 text-white pt-10 pb-16 sm:pt-16 sm:pb-20 lg:pt-20 lg:pb-28 overflow-hidden">
        <div className="absolute inset-0 bg-black/30"></div>
        <div className="absolute inset-0">
          <div className="absolute top-20 left-10 w-64 h-64 bg-yellow-400/10 rounded-full blur-3xl"></div>
          <div className="absolute bottom-20 right-10 w-80 h-80 bg-indigo-400/10 rounded-full blur-3xl"></div>
        </div>

        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          {promo && (
            <div className="inline-flex items-center gap-2 bg-yellow-400/15 border border-yellow-300/40 text-yellow-200 rounded-full px-4 py-2 text-sm sm:text-base font-semibold mb-6">
              🎁 Promo{promoUntil && ` s/d ${promoUntil}`}: {promoText}
            </div>
          )}

          <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold leading-tight">
            {nicheInfo ? nicheInfo.headline : 'Website Profesional yang Bikin Bisnis Anda'}{' '}
            <span className="text-yellow-300">{nicheInfo ? nicheInfo.highlight : 'Dipercaya & Mudah Ditemukan Pelanggan'}</span>
          </h1>

          <p className="text-base sm:text-lg md:text-xl text-gray-200 max-w-3xl mx-auto mt-6 mb-8 md:mb-10 leading-relaxed">
            {nicheInfo ? `${nicheInfo.subtitle} ` : 'Jasa pembuatan website untuk UMKM & bisnis di Tangerang Selatan, Tangerang & Jabodetabek. '}
            Mulai <strong className="text-white">{nicheInfo ? nicheInfo.priceFrom : 'Rp 800 ribu'}</strong>, selesai dalam <strong className="text-white">1-2 minggu</strong>, dan Anda bisa lihat mockup desainnya dulu <strong className="text-white">sebelum bayar</strong>.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center px-4">
            <a
              href={waLink(DEFAULT_WA_TEXT)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => handleWaClick('hero')}
              className="inline-flex items-center justify-center gap-3 bg-green-500 hover:bg-green-600 text-white px-6 md:px-8 py-4 rounded-xl text-base md:text-lg font-semibold transform hover:scale-105 transition-all shadow-2xl"
            >
              <WaIcon />
              Konsultasi Gratis via WhatsApp
            </a>
            <button
              onClick={() => scrollToSection('services')}
              className="border-2 border-white text-white px-6 md:px-8 py-4 rounded-xl text-base md:text-lg font-semibold hover:bg-white hover:text-indigo-600 transition-all"
            >
              Lihat Paket Harga
            </button>
          </div>

          <p className="text-sm text-gray-300 mt-5">Tanpa komitmen · Pembayaran bertahap 50/50 · Garansi bug-fix 3 bulan</p>

          {promoDeadline && (
            <div className="mt-8 inline-flex flex-col sm:flex-row items-center gap-3 bg-white/10 border border-white/20 rounded-2xl px-5 py-3">
              <span className="text-sm font-semibold text-yellow-200">⏳ Promo berakhir dalam</span>
              <Countdown to={promoDeadline} className="text-white" />
            </div>
          )}
        </div>
      </section>

      {/* Stats */}
      <section className="py-6 md:py-8 bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-8 text-center">
            <div className="p-3 md:p-6">
              <div className="text-3xl sm:text-4xl md:text-5xl font-bold text-indigo-600 mb-1 md:mb-2">
                <IsolatedCounter end={15} suffix="+" />
              </div>
              <div className="text-base md:text-xl font-semibold text-gray-900">Project Selesai</div>
            </div>
            <div className="p-3 md:p-6">
              <div className="text-3xl sm:text-4xl md:text-5xl font-bold text-indigo-600 mb-1 md:mb-2">1-2</div>
              <div className="text-base md:text-xl font-semibold text-gray-900">Minggu Pengerjaan</div>
            </div>
            <div className="p-3 md:p-6">
              <div className="text-3xl sm:text-4xl md:text-5xl font-bold text-indigo-600 mb-1 md:mb-2">800rb</div>
              <div className="text-base md:text-xl font-semibold text-gray-900">Harga Mulai</div>
              <div className="hidden md:block text-base text-gray-600 mt-1">Sudah termasuk domain .com</div>
            </div>
            <div className="p-3 md:p-6">
              <div className="text-3xl sm:text-4xl md:text-5xl font-bold text-indigo-600 mb-1 md:mb-2">3 Bln</div>
              <div className="text-base md:text-xl font-semibold text-gray-900">Garansi Bug-fix</div>
              <div className="hidden md:block text-base text-gray-600 mt-1">Setelah website live</div>
            </div>
          </div>
        </div>
      </section>

      {/* Tentang BerStudio Section */}
      <section id="about" className="relative pt-10 pb-16 sm:pt-12 sm:pb-20 lg:pt-16 lg:pb-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">
            <div className="order-2 lg:order-1">
              <p className="text-sm md:text-base font-semibold text-indigo-600 uppercase tracking-wider mb-3">Tentang BerStudio</p>
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-gray-900 leading-tight">
                Studio Website untuk Bisnis yang Ingin Terlihat Profesional
              </h2>
              <p className="text-base sm:text-lg lg:text-xl text-gray-600 mt-4 lg:mt-6 leading-relaxed">
                BerStudio adalah studio pembuatan website yang sudah menangani project untuk kampus, pemerintahan nagari, hingga organisasi, termasuk sistem peminjaman fasilitas yang dipakai resmi oleh Universitas Andalas. Kini berbasis di Tangerang Selatan, standar kerja yang sama kami bawa untuk membantu UMKM di Tangsel, Tangerang & Jabodetabek punya website yang rapi, cepat, dan membuat calon pembeli lebih percaya.
              </p>
              <div className="mt-6 lg:mt-8 bg-gradient-to-r from-indigo-50 to-blue-50 p-4 lg:p-6 rounded-xl border-l-4 border-indigo-500">
                <h3 className="text-lg lg:text-xl font-bold text-gray-900 mb-4 lg:mb-6 flex items-center">
                  <span className="w-2 h-2 bg-indigo-600 rounded-full mr-3"></span>
                  Mengapa Memilih BerStudio?
                </h3>
                <ul className="space-y-3 lg:space-y-4 text-sm lg:text-base text-gray-700">
                  <li className="flex items-center">
                    <svg className="w-5 h-5 lg:w-6 lg:h-6 text-indigo-600 mr-3 lg:mr-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span className="font-medium">Website live dalam 1-2 minggu</span>
                  </li>
                  <li className="flex items-center">
                    <svg className="w-5 h-5 lg:w-6 lg:h-6 text-indigo-600 mr-3 lg:mr-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span className="font-medium">Loading speed optimal & SEO ready</span>
                  </li>
                  <li className="flex items-center">
                    <svg className="w-5 h-5 lg:w-6 lg:h-6 text-indigo-600 mr-3 lg:mr-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span className="font-medium">Support & maintenance berkelanjutan</span>
                  </li>
                </ul>
              </div>
            </div>
            <div className="relative order-1 lg:order-2 flex justify-center lg:justify-end">
              <div className="absolute -top-4 -left-2 w-72 h-72 bg-indigo-200 rounded-3xl rotate-6 opacity-50"></div>
              <div className="absolute -bottom-4 right-0 w-64 h-64 bg-purple-200 rounded-3xl -rotate-3 opacity-40"></div>

              {/* Showcase: screenshot project bergantian dalam bingkai browser */}
              {showcase && (
              <div className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden border border-gray-200">
                <div className="flex items-center gap-2 px-4 py-3 bg-gray-100 border-b border-gray-200">
                  <span className="w-3 h-3 rounded-full bg-red-400"></span>
                  <span className="w-3 h-3 rounded-full bg-yellow-400"></span>
                  <span className="w-3 h-3 rounded-full bg-green-400"></span>
                  <span className="ml-3 flex-1 text-xs text-gray-500 bg-white rounded-md px-3 py-1 truncate">
                    {hostOf(showcase.demoUrl) || 'berstudio.id/portfolio'}
                  </span>
                </div>
                <div className="relative h-72 lg:h-80 bg-gray-50">
                  {showcaseProjects.map((p, i) => (
                    <img
                      key={p.id}
                      src={assetUrl(p.image)}
                      alt={i === showcaseIdx ? `Contoh website buatan BerStudio: ${p.title}` : ''}
                      loading={i === 0 ? 'eager' : 'lazy'}
                      className={`absolute inset-0 w-full h-full object-cover object-top transition-opacity duration-700 ${i === showcaseIdx ? 'opacity-100' : 'opacity-0'}`}
                    />
                  ))}
                </div>
                <div className="px-5 py-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm text-gray-500">{showcase.categories?.[0] ? CATEGORY_LABELS[showcase.categories[0]] : 'Project'}</div>
                    <div className="font-bold text-gray-900 truncate">{showcase.title}</div>
                  </div>
                  {showcase.demoUrl && (
                    <span className="shrink-0 bg-green-100 text-green-700 text-xs font-semibold px-3 py-1 rounded-full">● Live</span>
                  )}
                </div>
                {showcaseProjects.length > 1 && (
                  <div className="flex justify-center gap-1.5 pb-4">
                    {showcaseProjects.map((p, i) => (
                      <button
                        key={p.id}
                        type="button"
                        aria-label={`Tampilkan ${p.title}`}
                        onClick={() => setShowcaseIdx(i)}
                        className={`h-1.5 rounded-full transition-all ${i === showcaseIdx ? 'w-6 bg-indigo-600' : 'w-1.5 bg-gray-300'}`}
                      />
                    ))}
                  </div>
                )}
              </div>
              )}
            </div>
          </div>
        </div>
      </section>


      {/* Pita logo klien */}
      <section aria-label="Klien BerStudio" className="py-6 md:py-8 bg-white border-y border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {clients.length >= 6 ? (
            <Marquee
              className="-mx-4 sm:mx-0 py-4"
              items={clients}
              secondsPerItem={3}
              renderItem={(c, copy) => <ClientLogo key={`${copy}-${c.id}`} client={c} />}
            />
          ) : (
            <div className="flex flex-wrap justify-center py-4">
              {clients.map((c) => <ClientLogo key={c.id} client={c} />)}
            </div>
          )}
        </div>
      </section>

      {/* Process Section */}
      <section id="process" className="relative py-14 md:py-20 lg:py-28 bg-gray-950 text-white overflow-hidden">
        <div aria-hidden="true" className="absolute -top-32 left-1/4 w-96 h-96 bg-indigo-600/30 rounded-full blur-3xl"></div>
        <div aria-hidden="true" className="absolute -bottom-32 right-1/4 w-96 h-96 bg-fuchsia-600/20 rounded-full blur-3xl"></div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10 md:mb-14 lg:mb-20">
            <p className="text-sm md:text-base font-semibold text-yellow-300 uppercase tracking-wider mb-3">Cara Kerja</p>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-5">
              4 Langkah, <span className="bg-gradient-to-r from-yellow-300 to-pink-400 bg-clip-text text-transparent">Website Anda Online</span>
            </h2>
            <p className="text-lg text-gray-300 max-w-2xl mx-auto">
              Anda tidak perlu paham teknis. Bagian Anda cukup sedikit, sisanya kami yang urus.
            </p>
          </div>

          <ol className="relative grid gap-4 md:gap-6 lg:grid-cols-4 lg:gap-6">
            {/* Garis penghubung antar langkah */}
            <div aria-hidden="true" className="hidden lg:block absolute top-9 left-[12.5%] right-[12.5%] h-0.5 bg-gradient-to-r from-green-400 via-pink-400 to-indigo-500"></div>
            <div aria-hidden="true" className="lg:hidden absolute left-7 md:left-9 top-9 bottom-9 w-0.5 bg-gradient-to-b from-green-400 via-pink-400 to-indigo-500"></div>

            {PROCESS_STEPS.map((step, idx) => (
              <li key={step.title} className="relative flex lg:flex-col items-start lg:items-center gap-3 md:gap-5">
                <div className={`relative z-10 w-14 h-14 md:w-[72px] md:h-[72px] shrink-0 rounded-2xl bg-gradient-to-br ${step.color} flex items-center justify-center shadow-xl ring-4 md:ring-8 ring-gray-950`}>
                  <svg className="w-6 h-6 md:w-8 md:h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={step.icon} />
                  </svg>
                  <span className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-white text-gray-900 text-sm font-bold flex items-center justify-center shadow">
                    {idx + 1}
                  </span>
                </div>

                <div className="flex-1 w-full bg-white/5 border border-white/10 rounded-2xl p-4 md:p-5 lg:p-6 backdrop-blur-sm hover:bg-white/10 hover:border-white/20 transition-colors">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-2 md:mb-0 md:block">
                    <span className="inline-block text-xs font-semibold px-3 py-1 rounded-full bg-white/10 text-yellow-200 md:mb-3">
                      {step.tag}
                    </span>
                    <h3 className="order-first md:order-none text-lg md:text-xl font-bold md:mb-4">{step.title}</h3>
                  </div>
                  <div className="space-y-2 md:space-y-3 text-sm">
                    <div className="flex gap-3">
                      <span className="shrink-0 w-14 text-gray-400 font-medium">Anda</span>
                      <span className="text-gray-200">{step.you}</span>
                    </div>
                    <div className="flex gap-3">
                      <span className="shrink-0 w-14 text-green-400 font-semibold">Kami</span>
                      <span className="text-white font-medium">{step.us}</span>
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-10 md:mt-14 flex flex-col sm:flex-row items-center justify-center gap-4 text-center">
            <p className="text-gray-300">Langkah 1 & 2 gratis, tanpa komitmen.</p>
            <a
              href={waLink(DEFAULT_WA_TEXT)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => handleWaClick('cara_kerja')}
              className="inline-flex items-center gap-3 bg-green-500 hover:bg-green-600 text-white px-7 py-3.5 rounded-xl font-semibold transition-all shadow-lg"
            >
              <WaIcon className="w-5 h-5" />
              Mulai Langkah 1 Sekarang
            </a>
          </div>
        </div>
      </section>

      {/* Projects Section */}
      <section id="projects" className="py-14 md:py-20 lg:py-28 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12 lg:mb-16">
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-gray-900 mb-5">
              Website yang Sudah Dipakai Nyata
            </h2>
            <p className="text-lg md:text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed">
              Bukan sekadar desain contoh. Website-website ini aktif dipakai oleh kampus, pemerintahan nagari, dan organisasi.
            </p>
          </div>

          {/* Satu baris, digeser ke samping. Desktop: tombol panah. */}
          <div className="relative">
          <div ref={projectsRowRef} className="flex gap-5 lg:gap-8 overflow-x-auto snap-x snap-mandatory scroll-smooth scrollbar-thin -mx-4 px-4 scroll-px-4 sm:mx-0 sm:px-0 sm:scroll-px-0 pb-4">
            {PROJECTS.map((project) => (
              <article
                key={project.id}
                className="group snap-start shrink-0 w-[85%] sm:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-4rem)/3)] flex flex-col bg-white rounded-2xl border border-gray-200 overflow-hidden hover:shadow-xl hover:border-indigo-200 transition-shadow duration-300"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-gray-100 border-b border-gray-100">
                  <img
                    src={assetUrl(project.image)}
                    alt={`Tampilan website ${project.title}`}
                    loading="lazy"
                    className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  {project.categories?.[0] && (
                    <span className="absolute top-3 left-3 bg-white/95 text-gray-800 text-xs font-semibold px-3 py-1 rounded-full shadow-sm">
                      {CATEGORY_LABELS[project.categories[0]]}
                    </span>
                  )}
                </div>

                <div className="flex flex-col flex-1 p-5 lg:p-6">
                  <h3 className="text-lg lg:text-xl font-bold text-gray-900 mb-2">{project.title}</h3>
                  <p className="text-sm lg:text-base text-gray-600 leading-relaxed line-clamp-3 mb-4">{project.description}</p>

                  <div className="flex flex-wrap gap-1.5 mb-5">
                    {project.tags?.map((tag) => (
                      <span key={tag} className="bg-gray-100 text-gray-600 text-xs px-2.5 py-1 rounded-md font-medium">{tag}</span>
                    ))}
                  </div>

                  <div className="mt-auto pt-4 border-t border-gray-100 flex items-center justify-between gap-3">
                    {project.demoUrl ? (
                      <>
                        <span className="text-sm text-gray-400 truncate">{hostOf(project.demoUrl)}</span>
                        <a
                          href={project.demoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="shrink-0 inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:text-indigo-800"
                        >
                          Lihat website
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                          </svg>
                        </a>
                      </>
                    ) : (
                      <span className="text-sm text-gray-400">Sistem internal klien</span>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
          {PROJECTS.length > 3 && ['prev', 'next'].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => scrollProjects(d === 'prev' ? -1 : 1)}
              aria-label={d === 'prev' ? 'Project sebelumnya' : 'Project berikutnya'}
              className={`hidden lg:flex absolute top-1/3 ${d === 'prev' ? '-left-5' : '-right-5'} w-11 h-11 items-center justify-center rounded-full bg-white border border-gray-200 shadow-md text-gray-700 hover:text-indigo-600 hover:border-indigo-300 transition-colors`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={d === 'prev' ? 'M15 19l-7-7 7-7' : 'M9 5l7 7-7 7'} />
              </svg>
            </button>
          ))}
          </div>
          {PROJECTS.length > 1 && (
            <p className="text-center text-sm text-gray-400 mt-3">Geser untuk melihat project lainnya →</p>
          )}
        </div>
      </section>

      {/* Website vs Instagram / Marketplace */}
      <section id="comparison" className="py-14 md:py-20 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8 md:mb-12">
            <h2 className="text-2xl sm:text-4xl md:text-5xl font-bold text-gray-900 mb-4 md:mb-6">
              Sudah Jualan di Instagram & Shopee, <span className="text-indigo-600">Kenapa Masih Perlu Website?</span>
            </h2>
            <p className="text-base md:text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed">
              Instagram dan marketplace tetap penting untuk menjangkau pembeli. Website melengkapinya: tempat yang sepenuhnya milik bisnis Anda.
            </p>
          </div>

          {/* Desktop: tabel */}
          <div className="hidden md:block overflow-hidden rounded-2xl border border-gray-200 shadow-sm">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-gray-50 text-gray-700">
                  <th className="p-5 font-semibold w-1/4"></th>
                  <th className="p-5 font-semibold">Instagram / TikTok</th>
                  <th className="p-5 font-semibold">Marketplace</th>
                  <th className="p-5 font-bold text-white bg-indigo-600">Website Sendiri</th>
                </tr>
              </thead>
              <tbody>
                {COMPARISON.map((row) => (
                  <tr key={row.aspect} className="border-t border-gray-100">
                    <td className="p-5 font-semibold text-gray-900">{row.aspect}</td>
                    <td className="p-5 text-gray-600">{row.social}</td>
                    <td className="p-5 text-gray-600">{row.marketplace}</td>
                    <td className="p-5 text-indigo-900 font-medium bg-indigo-50">✓ {row.website}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile: pilih pembanding, lalu tiap aspek jadi satu baris ringkas */}
          <div className="md:hidden">
            <div className="flex p-1 mb-4 bg-gray-100 rounded-xl" role="tablist" aria-label="Bandingkan website dengan">
              {[['social', 'vs Instagram/TikTok'], ['marketplace', 'vs Marketplace']].map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={compareWith === key}
                  onClick={() => setCompareWith(key)}
                  className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-colors ${compareWith === key ? 'bg-white text-indigo-700 shadow-sm' : 'text-gray-500'}`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="rounded-2xl border border-gray-200 overflow-hidden divide-y divide-gray-100">
              <div className="grid grid-cols-2 text-xs font-bold uppercase tracking-wide">
                <div className="px-3 py-2 bg-gray-50 text-gray-500">{compareWith === 'social' ? 'Instagram' : 'Marketplace'}</div>
                <div className="px-3 py-2 bg-indigo-600 text-white">Website Sendiri</div>
              </div>
              {COMPARISON.map((row) => (
                <div key={row.aspect}>
                  <div className="px-3 pt-2.5 text-xs font-semibold text-gray-900">{row.aspect}</div>
                  <div className="grid grid-cols-2 text-[13px] leading-snug">
                    <div className="px-3 pt-1 pb-2.5 text-gray-500">{row[compareWith]}</div>
                    <div className="px-3 pt-1 pb-2.5 text-indigo-900 font-medium bg-indigo-50/60">✓ {row.website}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="text-center mt-10">
            <a
              href={waLink(DEFAULT_WA_TEXT)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => handleWaClick('perbandingan')}
              className="inline-flex items-center gap-3 bg-green-500 hover:bg-green-600 text-white px-8 py-4 rounded-xl text-lg font-semibold transition-all shadow-lg"
            >
              <WaIcon />
              Tanya Dulu, Gratis
            </a>
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section id="services" className="py-14 md:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl sm:text-5xl font-bold text-gray-900 mb-4 md:mb-6">
            Paket Harga Website
          </h2>
          <p className="text-base md:text-xl text-gray-600 max-w-3xl mx-auto mb-6 leading-relaxed">
            Harga jelas di depan, sudah termasuk domain .com & hosting. Bingung pilih yang mana? Tanya dulu, konsultasinya gratis.
          </p>
          {promo && (
            <div className="inline-block bg-yellow-50 border border-yellow-300 text-yellow-900 rounded-xl px-5 py-3 font-semibold mb-8">
              🎁 Promo{promoUntil && ` s/d ${promoUntil}`}: {promoText}
            </div>
          )}

          {/* Niche Selector: disembunyikan di halaman kategori supaya pengunjung iklan tetap fokus */}
          {niche ? (
            <p className="mb-8 md:mb-12 text-gray-500">
              Butuh jenis website lain? <a href="/#services" className="text-indigo-600 font-semibold hover:underline">Lihat semua paket</a>
            </p>
          ) : (
          <div className="flex flex-wrap justify-center gap-2 mb-8 md:mb-12">
            {[
              { key: 'landing-page', label: 'Landing Page' },
              { key: 'company-profile', label: 'Company Profile' },
              { key: 'toko-online', label: 'Toko Online' },
              { key: 'event-seminar', label: 'Event & Seminar' }
            ].map((n) => (
              <button
                key={n.key}
                onClick={() => setSelectedNiche(n.key)}
                className={`px-4 py-2 md:px-6 md:py-3 text-sm md:text-base rounded-lg font-semibold transition-all ${selectedNiche === n.key
                  ? 'bg-indigo-600 text-white shadow-lg'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
              >
                {n.label}
              </button>
            ))}
          </div>
          )}
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* HP: kartu digeser ke samping (paket rekomendasi tampil duluan). Desktop: grid 3 kolom. */}
          <div className="flex md:grid md:grid-cols-3 gap-4 md:gap-8 overflow-x-auto md:overflow-visible snap-x snap-mandatory -mx-4 px-4 md:mx-0 md:px-0 pt-5 pb-4 md:pb-0">
            {PACKAGES[selectedNiche].map((pkg, index) => (
              <div
                key={index}
                className={`relative snap-center shrink-0 w-[85%] sm:w-[60%] md:w-auto bg-white rounded-2xl shadow-sm hover:shadow-xl transition-all duration-300 md:hover:-translate-y-2 ${pkg.isRecommended ? 'ring-2 ring-indigo-500 order-first md:order-none' : 'border border-gray-200'
                  }`}
              >
                {pkg.isRecommended && (
                  <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                    <span className="bg-indigo-600 text-white px-5 py-2 rounded-full text-base font-semibold">
                      Recommended
                    </span>
                  </div>
                )}

                <div className="p-6 md:p-8">
                  <h3 className="text-xl md:text-2xl font-bold text-gray-900 mb-1 md:mb-2">{pkg.name}</h3>
                  <div className="text-2xl md:text-3xl font-bold text-indigo-600 mb-4 md:mb-6">{pkg.price}</div>

                  <ul className="space-y-2 md:space-y-3 mb-6 md:mb-8 text-sm md:text-base">
                    {pkg.features.map((feature, idx) => (
                      <li key={idx} className="flex items-start">
                        <svg className="w-5 h-5 text-green-500 mt-0.5 mr-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        <span className="text-gray-600">{feature}</span>
                      </li>
                    ))}
                  </ul>

                  <a
                    href={waLink(`Halo BerStudio, saya tertarik dengan paket ${pkg.name} (${pkg.price}) untuk website ${selectedNiche.replace('-', ' ')}. ${promo ? ` Apakah promo ${promoText} masih berlaku?` : ''}`)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => handleWaClick('paket', { content_category: selectedNiche, content_ids: [pkg.name] })}
                    className={`w-full py-3 rounded-lg font-semibold transition-all inline-flex items-center justify-center gap-2 ${pkg.isRecommended
                      ? 'bg-green-500 text-white hover:bg-green-600'
                      : 'border-2 border-green-500 text-green-600 hover:bg-green-500 hover:text-white'
                      }`}
                  >
                    <WaIcon className="w-5 h-5" />
                    Pilih Paket via WhatsApp
                  </a>
                  {pkg.note && (
                    <p className="text-sm text-gray-500 text-center mt-3 italic">
                      *{pkg.note}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
          <p className="md:hidden text-center text-sm text-gray-400 mt-2">Geser untuk melihat paket lainnya →</p>
        </div>
      </section>

      {/* Why Choose Me Section */}
      <section id="why-choose" className="py-14 md:py-20 bg-gradient-to-br from-gray-50 to-indigo-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10 md:mb-16">

            <h2 className="text-3xl sm:text-5xl font-bold text-gray-900 mb-4 md:mb-6">
              Kenapa Harus di Ber<span className="text-indigo-600">Studio</span>?
            </h2>
            <p className="text-base md:text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed">
              Beberapa alasan mengapa BerStudio menjadi pilihan terbaik untuk mengembangkan website Anda
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3 md:gap-4">
            <div className="flex md:block items-start gap-4 text-left md:text-center p-4 md:p-8 bg-white rounded-2xl shadow-sm hover:shadow-xl transition-all duration-300 md:hover:-translate-y-2">
              <div className="w-12 h-12 md:w-16 md:h-16 shrink-0 bg-gradient-to-br from-blue-500 to-blue-700 rounded-xl md:rounded-2xl flex items-center justify-center md:mx-auto md:mb-6">
                <svg className="w-6 h-6 md:w-8 md:h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <div>
                <h3 className="text-base md:text-xl font-bold text-gray-900 mb-1 md:mb-4">Pengerjaan Cepat</h3>
                <p className="text-sm md:text-base text-gray-600">Website Anda siap dalam 1-2 minggu, sudah dites di HP maupun laptop sebelum diserahkan</p>
              </div>
            </div>

            <div className="flex md:block items-start gap-4 text-left md:text-center p-4 md:p-8 bg-white rounded-2xl shadow-sm hover:shadow-xl transition-all duration-300 md:hover:-translate-y-2">
              <div className="w-12 h-12 md:w-16 md:h-16 shrink-0 bg-gradient-to-br from-red-400 to-red-600 rounded-xl md:rounded-2xl flex items-center justify-center md:mx-auto md:mb-6">
                <svg className="w-6 h-6 md:w-8 md:h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <h3 className="text-base md:text-xl font-bold text-gray-900 mb-1 md:mb-4">Kualitas Terjamin</h3>
                <p className="text-sm md:text-base text-gray-600">Website dioptimasi untuk kecepatan loading dan SEO dasar, supaya bisnis Anda lebih mudah ditemukan di Google</p>
              </div>
            </div>

            <div className="flex md:block items-start gap-4 text-left md:text-center p-4 md:p-8 bg-white rounded-2xl shadow-sm hover:shadow-xl transition-all duration-300 md:hover:-translate-y-2">
              <div className="w-12 h-12 md:w-16 md:h-16 shrink-0 bg-gradient-to-br from-purple-400 to-purple-600 rounded-xl md:rounded-2xl flex items-center justify-center md:mx-auto md:mb-6">
                <svg className="w-6 h-6 md:w-8 md:h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a1.994 1.994 0 01-1.414-.586m0 0L11 14h4a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2v4l.586-.586z" />
                </svg>
              </div>
              <div>
                <h3 className="text-base md:text-xl font-bold text-gray-900 mb-1 md:mb-4">Dukungan Penuh Untuk Anda</h3>
                <p className="text-sm md:text-base text-gray-600">Garansi bug-fix 3 bulan, plus support teknis &amp; maintenance 1-6 bulan sesuai paket</p>
              </div>
            </div>

            <div className="flex md:block items-start gap-4 text-left md:text-center p-4 md:p-8 bg-white rounded-2xl shadow-sm hover:shadow-xl transition-all duration-300 md:hover:-translate-y-2">
              <div className="w-12 h-12 md:w-16 md:h-16 shrink-0 bg-gradient-to-br from-orange-400 to-orange-600 rounded-xl md:rounded-2xl flex items-center justify-center md:mx-auto md:mb-6">
                <svg className="w-6 h-6 md:w-8 md:h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <h3 className="text-base md:text-xl font-bold text-gray-900 mb-1 md:mb-4">Harga Transparan</h3>
                <p className="text-sm md:text-base text-gray-600">Harga jelas tanpa biaya tersembunyi, pembayaran bertahap 50/50, plus garansi bug-fix 3 bulan</p>
              </div>
            </div>

            <div className="flex md:block items-start gap-4 text-left md:text-center p-4 md:p-8 bg-white rounded-2xl shadow-sm hover:shadow-xl transition-all duration-300 md:hover:-translate-y-2">
              <div className="w-12 h-12 md:w-16 md:h-16 shrink-0 bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-xl md:rounded-2xl flex items-center justify-center md:mx-auto md:mb-6">
                <svg className="w-6 h-6 md:w-8 md:h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
                </svg>
              </div>
              <div>
                <h3 className="text-base md:text-xl font-bold text-gray-900 mb-1 md:mb-4">Tinggal Terima Beres</h3>
                <p className="text-sm md:text-base text-gray-600">Dari konsep hingga launching, semua ditangani profesional. Kamu tinggal fokus ke bisnis</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      {shownTestimonials.length > 0 && (
      <section id="testimonials" className="py-14 md:py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10 md:mb-16">
            <h2 className="text-3xl sm:text-5xl font-bold text-gray-900 mb-4 md:mb-6">
              Kata Klien
            </h2>
            <p className="text-base md:text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed">
              Cerita langsung dari klien yang sudah bekerja sama dengan BerStudio.
            </p>
            {usingDemoTestimonials && (
              <p className="inline-block mt-4 text-sm font-semibold bg-yellow-100 text-yellow-800 rounded-full px-4 py-1">
                CONTOH: hanya tampil di mode development, tidak ikut ke website live
              </p>
            )}
          </div>

        </div>
        {shownTestimonials.length > 4 ? (
          <Marquee
            className="py-4"
            items={shownTestimonials}
            secondsPerItem={8}
            renderItem={(t, copy) => (
              <div key={`${copy}-${t.id}`} className="w-[320px] sm:w-[380px] shrink-0 px-3 flex">
                <TestimonialCard testimonial={t} />
              </div>
            )}
          />
        ) : (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {shownTestimonials.map((t) => <TestimonialCard key={t.id} testimonial={t} />)}
          </div>
        )}
      </section>
      )}

      {/* Contact Section */}
      <section id="contact" className="py-14 md:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10 md:mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-6">
              Minta Mockup Desain Gratis
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Isi form singkat ini atau langsung chat WhatsApp. Kami hubungi Anda kembali untuk konsultasi, tanpa komitmen.
            </p>
          </div>

          <div className="grid lg:grid-cols-2 gap-12">
            <div>
              <form onSubmit={handleFormSubmit} className="space-y-6">
                {/* Success/Error Messages */}
                {submitStatus === 'success' && (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                    <div className="flex">
                      <div className="flex-shrink-0">
                        <svg className="h-5 w-5 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </div>
                      <div className="ml-3">
                        <p className="text-sm font-medium text-green-800">
                          Terima kasih! Data Anda sudah terkirim. Kami akan segera menghubungi Anda via WhatsApp.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {submitStatus === 'error' && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                    <div className="flex">
                      <div className="flex-shrink-0">
                        <svg className="h-5 w-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </div>
                      <div className="ml-3">
                        <p className="text-sm font-medium text-red-800">
                          Terjadi kesalahan saat mengirim pesan. Silakan coba lagi atau hubungi melalui WhatsApp.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                <div>
                  <label htmlFor="name" className="block text-base font-semibold text-gray-700 mb-3">
                    Nama Lengkap
                  </label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    required
                    disabled={isSubmitting}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors disabled:bg-gray-100 disabled:cursor-not-allowed"
                    placeholder="Masukkan nama Anda"
                  />
                </div>

                <div>
                  <label htmlFor="whatsapp" className="block text-base font-semibold text-gray-700 mb-3">
                    Nomor WhatsApp
                  </label>
                  <input
                    type="tel"
                    id="whatsapp"
                    name="whatsapp"
                    value={formData.whatsapp}
                    onChange={handleInputChange}
                    required
                    disabled={isSubmitting}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors disabled:bg-gray-100 disabled:cursor-not-allowed"
                    placeholder="081234567890 atau +6281234567890"
                  />
                </div>

                <div>
                  <label htmlFor="projectType" className="block text-base font-semibold text-gray-700 mb-3">
                    Jenis Website
                  </label>
                  <select
                    id="projectType"
                    name="projectType"
                    value={formData.projectType}
                    onChange={handleInputChange}
                    disabled={isSubmitting}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors disabled:bg-gray-100 disabled:cursor-not-allowed"
                  >
                    <option>Landing Page</option>
                    <option>Company Profile</option>
                    <option>Toko Online</option>
                    <option>Event & Seminar</option>
                    <option>Belum tahu, mau konsultasi dulu</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="project" className="block text-base font-semibold text-gray-700 mb-3">
                    Ceritakan Bisnis Anda <span className="font-normal text-gray-400">(opsional)</span>
                  </label>
                  <textarea
                    id="project"
                    name="project"
                    value={formData.project}
                    onChange={handleInputChange}
                    rows={3}
                    disabled={isSubmitting}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors disabled:bg-gray-100 disabled:cursor-not-allowed"
                    placeholder="Contoh: Saya jualan kue di Padang, mau website untuk katalog & order via WA"
                  />
                </div>

                {/* Honeypot: bot mengisi kolom ini, manusia tidak melihatnya */}
                <input
                  type="text"
                  name="website"
                  value={formData.website}
                  onChange={handleInputChange}
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                  className="hidden"
                />

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-indigo-600 text-white py-4 rounded-lg text-lg font-semibold hover:bg-indigo-700 transform hover:scale-105 transition-all disabled:bg-gray-400 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center"
                >
                  {isSubmitting ? (
                    <>
                      <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Mengirim...
                    </>
                  ) : (
                    'Minta Mockup Gratis'
                  )}
                </button>
              </form>
            </div>

            <div className="lg:pl-8">
              <h3 className="text-2xl font-semibold text-gray-900 mb-6">Lebih Cepat via WhatsApp</h3>
              <div className="space-y-4">
{/* WhatsApp contact button */}
                <a
                  href={waLink(DEFAULT_WA_TEXT)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => handleWaClick('kontak')}
                  className="flex items-center p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <WaIcon className="w-6 h-6 text-green-600 mr-4" />
                  <div>
                    <div className="font-medium text-gray-900">WhatsApp</div>
                    <div className="text-gray-600">+62 895-1783-9374</div>
                  </div>
                </a>

                <a
                  href={`mailto:${EMAIL}`}
                  onClick={() => track('Contact', { method: 'email' })}
                  className="flex items-center p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <svg className="w-6 h-6 text-indigo-600 mr-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                  <div>
                    <div className="font-medium text-gray-900">Email</div>
                    <div className="text-gray-600">{EMAIL}</div>
                  </div>
                </a>

                <a
                  href={waLink('Halo BerStudio, saya di area Tangsel. Bisa atur jadwal meetup untuk konsultasi website?')}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => handleWaClick('meetup')}
                  className="flex items-center p-4 bg-indigo-50 border border-indigo-100 rounded-lg hover:bg-indigo-100 transition-colors"
                >
                  <svg className="w-6 h-6 text-indigo-600 mr-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a2 2 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                  <div>
                    <div className="font-medium text-gray-900">Di Tangsel & sekitarnya? Bisa ketemu langsung</div>
                    <div className="text-gray-600 text-sm">Atur jadwal meetup untuk konsultasi & lihat mockup bareng</div>
                  </div>
                </a>

              </div>

              <div className="mt-8 p-6 bg-indigo-50 rounded-xl">
                <h4 className="text-lg font-semibold text-gray-900 mb-3">Yang Anda Dapatkan</h4>
                <ul className="space-y-2 text-gray-600">
                  <li className="flex items-center">
                    <svg className="w-4 h-4 text-indigo-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    Gratis mockup desain sebelum bayar
                  </li>
                  <li className="flex items-center">
                    <svg className="w-4 h-4 text-indigo-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    Konsultasi 100% Gratis
                  </li>
                  <li className="flex items-center">
                    <svg className="w-4 h-4 text-indigo-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    Source code ownership penuh
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="py-14 md:py-20 bg-gray-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10 md:mb-16">
            <h2 className="text-3xl sm:text-5xl font-bold text-gray-900 mb-4 md:mb-6">
              Pertanyaan yang Sering Ditanyakan
            </h2>
            <p className="text-base md:text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed">
              Temukan jawaban untuk pertanyaan-pertanyaan umum seputar jasa pembuatan website
            </p>
          </div>

          <div className="space-y-3 md:space-y-6">
            {FAQ_DATA.map((faq, index) => (
              <div key={index} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                <button
                  onClick={() => setOpenFaq(openFaq === index ? null : index)}
                  className="w-full px-4 py-4 md:px-6 md:py-6 text-left flex justify-between items-center hover:bg-gray-50 transition-colors"
                >
                  <h3 className="text-base md:text-lg font-semibold text-gray-900 pr-4">
                    {faq.question}
                  </h3>
                  <svg
                    className={`w-5 h-5 text-gray-500 transition-transform duration-200 flex-shrink-0 ${openFaq === index ? 'rotate-180' : ''
                      }`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
                {openFaq === index && (
                  <div className="px-4 pb-4 md:px-6 md:pb-6">
                    <div className="border-t border-gray-100 pt-4">
                      <p className="text-gray-600 leading-relaxed">
                        {faq.answer}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>


        </div>
      </section>

      {/* Bottom CTA Jumbotron */}
      <section className="relative bg-gradient-to-r from-gray-900 via-purple-900 to-indigo-900 text-white py-14 sm:py-32">
        <div className="absolute inset-0 bg-black/30"></div>
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="mb-8">
            <h2 className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-6">
              Siap Mengubah Bisnis Anda dengan{' '}
              <span className="text-yellow-400">Website Profesional?</span>
            </h2>
            <p className="text-xl sm:text-2xl text-gray-200 max-w-4xl mx-auto leading-relaxed">
              Calon pelanggan mencari di Google sebelum membeli. Pastikan mereka menemukan bisnis Anda, bukan{' '}
              <strong className="text-yellow-400">kompetitor Anda</strong>
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-6 justify-center items-center mb-8">
            <div className="flex items-center text-lg">
              <svg className="w-6 h-6 text-green-400 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              <span>Konsultasi Gratis</span>
            </div>
            <div className="flex items-center text-lg">
              <svg className="w-6 h-6 text-green-400 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              <span>Gratis Mockup Desain</span>
            </div>
            <div className="flex items-center text-lg">
              <svg className="w-6 h-6 text-green-400 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              <span>Garansi Bug-fix 3 Bulan</span>
            </div>
          </div>

          <div className="space-y-4 sm:space-y-0 sm:space-x-6 flex flex-col sm:flex-row justify-center">
            <a
              href={waLink(DEFAULT_WA_TEXT)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => handleWaClick('cta_bawah')}
              className="inline-flex items-center justify-center bg-green-500 hover:bg-green-600 text-white px-8 py-4 rounded-xl text-lg font-semibold transform hover:scale-105 transition-all shadow-2xl"
            >
              <WaIcon className="w-6 h-6 mr-3" />
              Chat via WhatsApp Sekarang
            </a>
            <button
              onClick={() => scrollToSection('services')}
              className="border-2 border-white text-white px-8 py-4 rounded-xl text-lg font-semibold hover:bg-white hover:text-gray-900 transition-all"
            >
              Lihat Paket Harga
            </button>
          </div>

          <div className="mt-8 text-base text-gray-300 font-medium">
            {promo && <p>🎁 <strong>Promo{promoUntil && ` s/d ${promoUntil}`}:</strong> {promoText}</p>}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gradient-to-r from-gray-900 via-gray-800 to-gray-900 text-white py-16 border-t-4 border-indigo-600">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div className="text-center md:text-left mb-8 md:mb-0">
              <div className="text-3xl font-bold mb-3 bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent"><span className='text-gray-400'>Ber</span>Studio</div>
              <div className="text-lg text-gray-300">© <span suppressHydrationWarning>{new Date().getFullYear()}</span> BerStudio. All rights reserved.</div>
              <div className="text-base text-gray-400 mt-2">Tangerang Selatan, Banten · Melayani Tangerang & Jabodetabek</div>
            </div>

            <div className="flex flex-col items-center md:items-end gap-3">
              <a
                href={waLink(DEFAULT_WA_TEXT)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => handleWaClick('footer')}
                className="inline-flex items-center gap-2 text-gray-300 hover:text-white transition-colors"
              >
                <WaIcon className="w-6 h-6" />
                +62 895-1783-9374
              </a>
              <a
                href={`mailto:${EMAIL}`}
                onClick={() => track('Contact', { method: 'email' })}
                className="inline-flex items-center gap-2 text-gray-300 hover:text-white transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                {EMAIL}
              </a>
            </div>
          </div>
        </div>
      </footer>

      {/* Floating WhatsApp Button */}
      <a
        href={waLink(DEFAULT_WA_TEXT)}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => handleWaClick('floating')}
        className="fixed bottom-6 right-6 bg-green-500 hover:bg-green-600 text-white p-4 rounded-full shadow-lg hover:shadow-xl transform hover:scale-110 transition-all duration-300 z-50"
        aria-label="Contact via WhatsApp"
      >
        <WaIcon className="w-6 h-6" />
      </a>

      {/* Scroll to Top Button */}
      {showScrollTop && (
        <button
          onClick={scrollToTop}
          className="fixed bottom-24 right-6 bg-indigo-600 hover:bg-indigo-700 text-white p-3 rounded-full shadow-lg hover:shadow-xl transform hover:scale-110 transition-all duration-300 z-40"
          aria-label="Scroll to top"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" />
          </svg>
        </button>
      )}
    </div>
  );
}
