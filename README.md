# Website SMP Negeri 16 OKU

Dua website di Cloudflare Workers yang berbagi satu database:

| Website | Kode | Alamat contoh |
|---|---|---|
| Pengunjung | `src/web` | `namadomain.com` |
| Admin | `src/admin` | `admin.namadomain.com` |

Data disimpan di D1, foto di R2. Perubahan dari admin langsung tampil di website pengunjung.

## Menjalankan di komputer sendiri

```bash
npm install
cp .dev.vars.example .dev.vars
npm run db:local
npm run dev:web      # http://localhost:8787
npm run dev:admin    # http://localhost:8788, jalankan di terminal kedua
```

## Memasang ke Cloudflare

1. Masuk: `npx wrangler login`
2. Buat database: `npx wrangler d1 create smpn16oku`. Salin `database_id` ke `wrangler.web.jsonc` **dan** `wrangler.admin.jsonc`.
3. Aktifkan R2 di dashboard Cloudflare, lalu: `npx wrangler r2 bucket create smpn16oku-foto`
4. Buat tabel: `npm run db:remote`
5. Isi `PUBLIC_URL` di `wrangler.admin.jsonc` dengan alamat website pengunjung.
6. Pasang keduanya: `npm run deploy:web` lalu `npm run deploy:admin`
7. Simpan kode pemasangan (acak, minimal 20 karakter): `npx wrangler secret put SETUP_TOKEN -c wrangler.admin.jsonc`
8. Buka website admin, lalu buat akun memakai kode tadi. Setelah itu hapus kodenya:
   `npx wrangler secret delete SETUP_TOKEN -c wrangler.admin.jsonc`
9. Domain: di dashboard, buka tiap Worker, lalu Settings, Domains & Routes, Add, Custom domain.

## Lupa kata sandi

Hapus akun lama, atur `SETUP_TOKEN` baru (langkah 7), lalu buat akun lagi (langkah 8). Isi website tidak ikut terhapus.

```bash
npx wrangler d1 execute smpn16oku --remote -c wrangler.admin.jsonc --command "DELETE FROM sesi; DELETE FROM admin"
```

## Cadangan data

```bash
npx wrangler d1 export smpn16oku --remote -c wrangler.web.jsonc --output cadangan.sql
```

Perintah ini hanya mencadangkan teks, bukan foto. Berkasnya memuat data akun admin, jadi jangan dibagikan.

## Sebelum diumumkan ke publik

- Cocokkan NPSN, SK pendirian, dan alamat dengan dokumen sekolah.
- Ganti semua bingkai "Letakkan foto di sini".
- Minta izin orang tua untuk foto atau nama siswa, dan izin guru untuk fotonya.
