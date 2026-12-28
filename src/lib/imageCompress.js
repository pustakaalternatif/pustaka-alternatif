// Memperkecil dan mengompres gambar di perangkat sebelum diunggah, agar ruang simpan hemat
// dan halaman cepat dibuka di HP. Sisi terpanjang maksimal 1600 px.
// Gambar biasa disimpan sebagai JPG; gambar berlatar transparan disimpan sebagai WEBP agar tetap transparan.
const MAX_SIDE = 1600;
const QUALITY = 0.8;

const loadImage = (file) => new Promise((resolve, reject) => {
  const url = URL.createObjectURL(file);
  const image = new Image();
  image.onload = () => { URL.revokeObjectURL(url); resolve(image); };
  image.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Foto tidak dapat dibaca.')); };
  image.src = url;
});

const hasTransparency = (context, width, height) => {
  const { data } = context.getImageData(0, 0, width, height);
  for (let index = 3; index < data.length; index += 4) if (data[index] < 250) return true;
  return false;
};

const toBlob = (canvas, type) => new Promise((resolve) => canvas.toBlob(resolve, type, QUALITY));

export async function compressImage(file) {
  if (!file || !/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
  try {
    const image = await loadImage(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext('2d');
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const transparent = file.type !== 'image/jpeg' && hasTransparency(context, canvas.width, canvas.height);
    const blob = await toBlob(canvas, transparent ? 'image/webp' : 'image/jpeg');
    // Peramban yang tidak bisa membuat WEBP mengembalikan PNG; keduanya tetap transparan.
    if (!blob || blob.size >= file.size || !/^image\/(jpeg|png|webp)$/.test(blob.type)) return file;
    const extension = blob.type === 'image/webp' ? 'webp' : blob.type === 'image/png' ? 'png' : 'jpg';
    return new File([blob], `${file.name.replace(/\.[^.]+$/, '') || 'foto'}.${extension}`, { type: blob.type });
  } catch {
    return file;
  }
}
