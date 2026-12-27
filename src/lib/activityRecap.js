// Aturan untuk rekap kegiatan: pembagian "Akan Datang" / "Telah Selesai", tautan video, dan bentuk data rekap.

// Hanya alamat https yang dipakai sebagai tautan, sehingga nilai tersimpan tidak bisa menjalankan skrip.
export const isHttpsUrl = (value) => /^https:\/\/\S+$/i.test(String(value || '').trim());

// Alamat tayangan YouTube diubah menjadi alamat pemutar; tautan lain (mis. rekaman Zoom) menghasilkan ''.
export function youtubeEmbedUrl(value) {
  const text = String(value || '').trim();
  if (!isHttpsUrl(text)) return '';
  const match = /^https:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|live\/|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,20})/i.exec(text);
  return match ? `https://www.youtube-nocookie.com/embed/${match[1]}` : '';
}

const toCount = (value) => {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? Math.round(number) : null;
};

// Jenis kegiatan yang tampil sebagai menu di halaman Kegiatan. Nilai yang disimpan adalah `slug`.
export const ACTIVITY_CATEGORIES = [
  { slug: 'interaksi-penulis', label: 'Interaksi dengan Penulis', intro: 'Pilih sesi yang Anda minati dan daftar melalui formulir pendaftarannya.' },
  { slug: 'konferensi-diskusi', label: 'Konferensi dan Diskusi', intro: 'Forum, seminar, dan diskusi terbuka seputar gagasan dalam buku-buku kami.' },
  { slug: 'riset-menulis', label: 'Riset dan Menulis', intro: 'Kelas dan pendampingan riset serta penulisan bagi pembaca dan calon penulis.' },
  { slug: 'wawancara-dialog', label: 'Wawancara dan Dialog', intro: 'Wawancara dan percakapan mendalam dengan penulis, peneliti, dan pemikir.' },
];
export const normalizeCategory = (value) => (ACTIVITY_CATEGORIES.some((item) => item.slug === value) ? value : '');
export const categoryLabel = (value) => ACTIVITY_CATEGORIES.find((item) => item.slug === value)?.label || '';

// Batas foto pilihan yang tampil di halaman rekap; foto lengkap ada di folder Google Drive.
export const MAX_RECAP_PHOTOS = 20;

// Jadwal sebuah kegiatan: daftar sesi { date, timeNote }. Kegiatan lama yang hanya punya
// satu tanggal/waktu dibaca sebagai Sesi 1.
export function normalizeSessions(raw, fallback) {
  const list = (Array.isArray(raw) ? raw : [])
    .map((session) => ({
      date: /^\d{4}-\d{2}-\d{2}$/.test(String(session?.date || '')) ? String(session.date) : '',
      timeNote: String(session?.timeNote || '').trim().slice(0, 80),
    }))
    .filter((session) => session.date || session.timeNote);
  if (list.length) return list;
  const date = String(fallback?.eventDate || '');
  const timeNote = String(fallback?.timeNote || '').trim();
  return date || timeNote ? [{ date, timeNote }] : [];
}

const sessionDates = (item) => {
  const dates = normalizeSessions(item?.sessions, item).map((session) => session.date).filter(Boolean).sort();
  return dates;
};
export const firstSessionDate = (item) => sessionDates(item)[0] || '';
export const lastSessionDate = (item) => sessionDates(item).at(-1) || '';

// Jumlah sesi di rekap: angka yang diisi admin, atau otomatis dari jumlah baris jadwal.
export function recapSessionCount(item) {
  const manual = normalizeRecap(item?.recap).sessionCount;
  if (manual) return manual;
  const count = normalizeSessions(item?.sessions, item).length;
  return count > 0 ? count : null;
}

export function normalizeRecap(raw) {
  const recap = raw && typeof raw === 'object' ? raw : {};
  return {
    participantCount: toCount(recap.participantCount),
    sessionCount: toCount(recap.sessionCount),
    conclusions: (Array.isArray(recap.conclusions) ? recap.conclusions : [])
      .map((item) => String(item || '').trim()).filter(Boolean),
    videoUrl: isHttpsUrl(recap.videoUrl) ? String(recap.videoUrl).trim() : '',
    photos: (Array.isArray(recap.photos) ? recap.photos : [])
      .map((photo) => ({ url: String(photo?.url || '').trim(), name: String(photo?.name || '').trim() }))
      .filter((photo) => photo.url).slice(0, MAX_RECAP_PHOTOS),
    driveUrl: isHttpsUrl(recap.driveUrl) ? String(recap.driveUrl).trim() : '',
    bookIds: (Array.isArray(recap.bookIds) ? recap.bookIds : [])
      .map(Number).filter((id) => Number.isSafeInteger(id) && id > 0),
  };
}

const time = (date) => (date ? Date.parse(`${date}T00:00:00`) : null);

// "Akan Datang": belum ditandai selesai, urut dari sesi pertama yang terdekat (tanpa tanggal di akhir).
// "Telah Selesai": sudah ditandai selesai oleh admin, urut dari sesi terakhir yang terbaru.
export function splitActivities(items) {
  const list = Array.isArray(items) ? items : [];
  const upcoming = list.filter((item) => !item.isFinished)
    .sort((a, b) => (time(firstSessionDate(a)) ?? Infinity) - (time(firstSessionDate(b)) ?? Infinity));
  const finished = list.filter((item) => item.isFinished)
    .sort((a, b) => (time(lastSessionDate(b)) ?? -Infinity) - (time(lastSessionDate(a)) ?? -Infinity));
  return { upcoming, finished };
}

// Tahun yang punya kegiatan, terbaru lebih dulu (untuk pilihan filter).
export function activityYears(items) {
  const years = new Set();
  (Array.isArray(items) ? items : []).forEach((item) => sessionDates(item).forEach((date) => years.add(date.slice(0, 4))));
  return [...years].sort().reverse();
}

// Pencarian berdasarkan judul atau pembicara, filter tahun (cocok bila salah satu sesi di tahun itu), dan jenis kegiatan.
export function filterActivities(items, { query = '', year = '', category = '' } = {}) {
  const needle = String(query).trim().toLowerCase();
  return (Array.isArray(items) ? items : []).filter((item) => {
    if (needle && !`${item.title || ''} ${item.speaker || ''}`.toLowerCase().includes(needle)) return false;
    if (category && item.category !== category) return false;
    if (year && !sessionDates(item).some((date) => date.startsWith(`${year}-`))) return false;
    return true;
  });
}
