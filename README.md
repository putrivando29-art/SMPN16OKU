# Website SMP Negeri 16 OKU

Dua website di Cloudflare Workers yang berbagi satu database:

| Website | Kode | Alamat contoh |
|---|---|---|
| Pengunjung | `src/web` | `namadomain.com` |
| Admin | `src/admin` | `admin.namadomain.com` |

Data dan foto disimpan di D1. Perubahan dari admin langsung tampil di website pengunjung.

## Menjalankan di komputer sendiri

```bash
npm install
cp .dev.vars.example .dev.vars
npm run db:local
npm run dev:web      # http://localhost:8787
npm run dev:admin    # http://localhost:8788, jalankan di terminal kedua
```

## Uji coba di Vercel

Vercel membaca `vercel.json`, jadi tidak ada yang perlu diatur di Build Settings. Situs pengunjung langsung tampil dengan isi awal.

Dashboard admin butuh database supaya isinya tidak hilang:

1. Di proyek Vercel, buka Storage, buat database **Turso**, lalu sambungkan ke proyek. Tabel dibuat otomatis, dan foto ikut disimpan di sini.
2. Di Settings, Environment Variables, tambahkan `SETUP_TOKEN` berisi kode acak minimal 20 karakter.
3. Di Settings, Domains, tambahkan alamat yang memuat kata "admin", misalnya `namaproyek-admin.vercel.app`. Alamat itu membuka dashboard.
4. Redeploy, buka alamat admin, lalu buat akun memakai kode tadi.

Versi Vercel diberi `noindex` supaya tidak muncul di Google.

## Di Cloudflare

| Website | Worker | Alamat sementara |
|---|---|---|
| Pengunjung | `web` | https://web.smpn16oku.workers.dev |
| Admin | `admin` | https://admin.smpn16oku.workers.dev |

Memasang perubahan kode (sekali saja `npx wrangler login` dulu):

```bash
npm run db:remote
npm run deploy:web
npm run deploy:admin
```

`db:remote` hanya perlu bila ada berkas baru di `migrations`.

Kode pemasangan akun admin (acak, minimal 20 karakter) disimpan sebagai `SETUP_TOKEN`. Hapus setelah akun dibuat:

```bash
npx wrangler secret put SETUP_TOKEN -c wrangler.admin.jsonc
npx wrangler secret delete SETUP_TOKEN -c wrangler.admin.jsonc
```

**Domain sendiri:** di dashboard, buka tiap Worker, lalu Settings, Domains & Routes, Add, Custom domain. Setelah itu ganti `PUBLIC_URL` di `wrangler.admin.jsonc` dan pasang ulang admin.

**Foto** disimpan di tabel `berkas` di D1, dikecilkan otomatis sampai paling besar 400 KB, ditambah versi kecil 80 KB. Database paket gratis dibatasi 500 MB. Bila hampir penuh, aktifkan R2 di dashboard, buat bucket `smpn16oku-foto`, pindahkan isi `berkas`, lalu aktifkan `r2_buckets` di kedua berkas wrangler.

## Lupa kata sandi

Hapus akun lama, atur `SETUP_TOKEN` baru (lihat bagian Di Cloudflare), lalu buat akun lagi di `/pasang`. Isi website tidak ikut terhapus.

```bash
npx wrangler d1 execute smpn16oku --remote -c wrangler.admin.jsonc --command "DELETE FROM sesi; DELETE FROM admin"
```

## Cadangan data

```bash
npx wrangler d1 export smpn16oku --remote -c wrangler.web.jsonc --output cadangan.sql
```

Cadangan ini memuat teks dan foto. Berkasnya memuat data akun admin, jadi jangan dibagikan.

## Sebelum diumumkan ke publik

- Cocokkan NPSN, SK pendirian, dan alamat dengan dokumen sekolah.
- Ganti semua bingkai "Letakkan foto di sini".
- Minta izin orang tua untuk foto atau nama siswa, dan izin guru untuk fotonya.
