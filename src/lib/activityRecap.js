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
      .filter((photo) => photo.url),
    bookIds: (Array.isArray(recap.bookIds) ? recap.bookIds : [])
      .map(Number).filter((id) => Number.isSafeInteger(id) && id > 0),
  };
}

const dateValue = (item) => (item.eventDate ? Date.parse(`${item.eventDate}T00:00:00`) : null);

// "Akan Datang": belum ditandai selesai, yang terdekat lebih dulu (tanpa tanggal di akhir).
// "Telah Selesai": sudah ditandai selesai oleh admin, yang terbaru lebih dulu.
export function splitActivities(items) {
  const list = Array.isArray(items) ? items : [];
  const upcoming = list.filter((item) => !item.isFinished)
    .sort((a, b) => (dateValue(a) ?? Infinity) - (dateValue(b) ?? Infinity));
  const finished = list.filter((item) => item.isFinished)
    .sort((a, b) => (dateValue(b) ?? -Infinity) - (dateValue(a) ?? -Infinity));
  return { upcoming, finished };
}
