# Panduan pemasangan: GitHub → Cloudflare Pages → Supabase

Situs ini adalah aplikasi Vite statis (SPA). Data, login admin, dan gambar sampul tetap berada di
project Supabase Anda yang sudah ada. Pindah dari Vercel ke Cloudflare **tidak mengubah apa pun di Supabase**.

## 0. Cadangkan data dulu

1. Buka situs lama → panel admin → **Pengaturan situs** → **Cadangan database Supabase** →
   **Download database (.json)**. Simpan berkasnya di tempat aman.
2. Gambar sampul tidak ikut dalam berkas itu. Unduh dari Supabase: **Storage → book-covers**.
3. Cadangan penuh (opsional): lihat https://supabase.com/docs/guides/platform/backups

## 1. Tambah tabel Kegiatan di Supabase (sekali saja)

1. Buka project Supabase Anda → **SQL Editor**.
2. Tempel seluruh isi `supabase/migrations/20261224_activities.sql` → **Run**.
   Skrip ini hanya menambah tabel `activities`; tabel lain tidak disentuh dan aman dijalankan ulang.

## 2. Unggah kode ke GitHub

Dari folder proyek ini (repository yang sudah ada):

```bash
git add .
git commit -m "Tambah menu Kegiatan"
git push origin main
```

Pastikan `.env.local` tidak ikut ter-commit (sudah dikecualikan oleh `.gitignore`).

## 3. Buat project di Cloudflare Pages

1. Masuk dasbor Cloudflare → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
2. Pilih repository GitHub situs ini, branch `main`.
3. Build settings:
   - Framework preset: **Vite** (atau None)
   - Build command: `npm run build`
   - Build output directory: `dist`
4. **Environment variables** (Production dan Preview), nilainya sama dengan yang dipakai di Vercel:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `NODE_VERSION` = `22`
   Jangan pernah memasukkan service-role key.
5. **Save and Deploy**. Setelah selesai, buka alamat `*.pages.dev` dan periksa beranda, katalog,
   `/kegiatan`, dan login `/admin`.

Berkas `public/_redirects` dan `public/_headers` sudah ada di proyek, jadi alamat seperti
`/buku/...` tetap terbuka saat dimuat ulang.

## 4. Izinkan alamat baru di Supabase

Supabase → **Authentication → URL Configuration**: tambahkan alamat `https://<nama>.pages.dev`
dan domain Anda ke **Redirect URLs**, dan set **Site URL** ke domain utama.

## 5. Pindahkan domain

1. Cloudflare Pages → project → **Custom domains** → **Set up a custom domain** → masukkan domain.
2. Ikuti petunjuk DNS yang ditampilkan Cloudflare.
3. Setelah domain aktif di Cloudflare dan situs sudah diperiksa, hapus domain dari project Vercel.

## 6. Pembaruan berikutnya

Setiap `git push` ke `main` otomatis dibangun dan ditayangkan ulang oleh Cloudflare Pages.
