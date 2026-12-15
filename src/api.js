// Backend BerStudio (server personal-portfolio di berstudio.id).
// Isi VITE_API_URL di .env dan di Vercel, mis. https://berstudio.id
const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export const hasApi = Boolean(API_URL);

/** Gambar upload dari admin (/uploads/...) ada di server API; /assets/... milik landing page sendiri. */
export function assetUrl(path) {
  if (!path) return '';
  return path.startsWith('/uploads/') ? `${API_URL}${path}` : path;
}

export async function fetchStudio() {
  if (!API_URL) return null;
  const res = await fetch(`${API_URL}/api/studio`);
  if (!res.ok) throw new Error(`API ${res.status}`);
  return res.json();
}

export async function submitLead(lead) {
  if (!API_URL) throw new Error('VITE_API_URL belum diisi');
  const res = await fetch(`${API_URL}/api/studio/leads`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(lead),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Gagal mengirim');
  return data;
}

/** Promo tanpa tanggal berakhir = berlaku sampai akhir bulan berjalan. */
export function promoEnd(promo) {
  if (promo?.endsAt) return new Date(promo.endsAt);
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth() + 1, 1, 0, 0, 0) ;
}
