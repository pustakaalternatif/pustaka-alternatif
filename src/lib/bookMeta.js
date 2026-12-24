// Tanggal terbit buku disimpan di kolom `year` sebagai teks: tanggal lengkap
// "2026-12-24", tahun saja "2026", atau keterangan seperti "Segera hadir".
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

export const isFullPublishDate = (value) => ISO_DATE.test(String(value || '').trim());

// Tahun saja, dipakai di kartu katalog dan daftar ringkas.
export const publishYear = (value) => {
  const text = String(value || '').trim();
  const match = ISO_DATE.exec(text);
  return match ? match[1] : text;
};

// Tanggal lengkap ("24 Desember 2026") bila tersedia; selain itu teks apa adanya.
export const publishDateLabel = (value) => {
  const text = String(value || '').trim();
  const match = ISO_DATE.exec(text);
  if (!match) return text;
  const month = MONTHS[Number(match[2]) - 1];
  return month ? `${Number(match[3])} ${month} ${match[1]}` : text;
};

// Angka urutan terbit. Tanpa tahun (mis. "Segera hadir") menghasilkan null.
export const publishSortValue = (value) => {
  const text = String(value || '').trim();
  const match = ISO_DATE.exec(text);
  if (match) return Number(match[1]) * 10000 + Number(match[2]) * 100 + Number(match[3]);
  const years = (text.match(/\d{4}/g) || []).map(Number);
  return years.length ? Math.max(...years) * 10000 : null;
};

// Buku tanpa tahun: yang "Akan terbit" dianggap paling baru, lainnya paling lama.
const sortValueOf = (book) => {
  const value = publishSortValue(book?.year);
  if (value !== null) return value;
  return book?.status === 'Akan terbit' ? Number.MAX_SAFE_INTEGER : 0;
};

export const comparePublish = (a, b, newestFirst = true) => {
  const diff = sortValueOf(a) - sortValueOf(b);
  if (diff !== 0) return newestFirst ? -diff : diff;
  const idDiff = (Number(a?.id) || 0) - (Number(b?.id) || 0);
  return newestFirst ? -idDiff : idDiff;
};

// Tautan toko hanya dipakai bila berupa alamat https.
export const cleanStoreUrl = (value) => {
  const text = String(value || '').trim();
  return /^https:\/\/\S+$/i.test(text) ? text : '';
};

export const storeLinksFor = (book, settings) => [
  { key: 'shopee', label: 'Shopee', url: cleanStoreUrl(book?.shopeeUrl) || cleanStoreUrl(settings?.shopeeUrl) },
  { key: 'tokopedia', label: 'Tokopedia', url: cleanStoreUrl(book?.tokopediaUrl) || cleanStoreUrl(settings?.tokopediaUrl) },
].filter((item) => item.url);
