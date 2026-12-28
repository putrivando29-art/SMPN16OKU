import { raw } from 'hono/html';
import type { Child } from 'hono/jsx';
import { KOLEKSI, PENGATURAN, type Kolom } from '../shared/skema.ts';
import { VERSI } from '../shared/versi.ts';

function Dokumen({ judul, children, kelas }: { judul: string; children?: Child; kelas?: string }) {
  return (
    <>
      {raw('<!doctype html>')}
      <html lang="id">
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <meta name="robots" content="noindex, nofollow" />
          <title>{judul} | Admin SMPN 16 OKU</title>
          <link rel="icon" href={`/aset-admin/logo.svg?v=${VERSI}`} type="image/svg+xml" />
          <link rel="stylesheet" href={`/aset-admin/gaya.css?v=${VERSI}`} />
          <script type="module" src={`/aset-admin/klien.js?v=${VERSI}`}></script>
        </head>
        <body class={kelas}>{children}</body>
      </html>
    </>
  );
}

export function Panel(p: { judul: string; path: string; publik: string; pesan?: string; children?: Child }) {
  const T = ({ h, children }: { h: string; children?: Child }) => (
    <li><a href={h} aria-current={(h === '/' ? p.path === '/' : p.path.startsWith(h)) ? 'page' : undefined}>{children}</a></li>
  );
  return (
    <Dokumen judul={p.judul}>
      <a class="lompat" href="#isi">Langsung ke isi</a>
      <header class="atas">
        <a class="merek" href="/"><img src={`/aset-admin/logo.svg?v=${VERSI}`} width="48" height="48" alt="" />Admin sekolah</a>
        <button class="tombol-menu" type="button" aria-expanded="false" aria-controls="menu">Menu</button>
      </header>
      <nav id="menu" class="samping" aria-label="Menu admin">
        <ul><T h="/">Ringkasan</T></ul>
        <h2>Isi website</h2>
        <ul>{Object.entries(KOLEKSI).map(([k, v]) => <T h={`/data/${k}`}>{v.judul}</T>)}</ul>
        <h2>Halaman</h2>
        <ul>{Object.entries(PENGATURAN).map(([k, v]) => <T h={`/atur/${k}`}>{v.judul}</T>)}</ul>
        <h2>Lainnya</h2>
        <ul><T h="/akun">Akun</T><li><a href={p.publik} target="_blank" rel="noopener">Lihat website</a></li></ul>
        <form method="post" action="/keluar"><button class="tombol garis">Keluar</button></form>
      </nav>
      <main id="isi">
        {p.pesan && <p class="pesan" role="status">{p.pesan}</p>}
        <h1>{p.judul}</h1>
        {p.children}
      </main>
    </Dokumen>
  );
}

export function Gerbang(p: { judul: string; galat?: string; children?: Child }) {
  return (
    <Dokumen judul={p.judul} kelas="gerbang">
      <main>
        <img src={`/aset-admin/logo.svg?v=${VERSI}`} width="88" height="88" alt="Lambang Tut Wuri Handayani" />
        <h1>{p.judul}</h1>
        <noscript><p class="galat">Aktifkan JavaScript di browser untuk masuk.</p></noscript>
        <p class="galat" role="alert" data-galat hidden={!p.galat}>{p.galat}</p>
        {p.children}
      </main>
    </Dokumen>
  );
}

export function Isian({ k, nilai, galat }: { k: Kolom; nilai: string; galat?: string }) {
  const id = `f-${k.nama}`;
  const ket = [k.petunjuk && `${id}-p`, galat && `${id}-g`].filter(Boolean).join(' ') || undefined;
  const umum = { id, name: k.nama, 'aria-describedby': ket, 'aria-invalid': galat ? ('true' as const) : undefined };
  if (k.tipe === 'centang')
    return <div class="isian centang"><input type="checkbox" value="1" checked={nilai === '1'} {...umum} /><label for={id}>{k.label}</label></div>;
  return (
    <div class="isian">
      <label for={id}>{k.label}{k.wajib && <span> (wajib)</span>}</label>
      {k.petunjuk && <p class="petunjuk" id={`${id}-p`}>{k.petunjuk}</p>}
      {k.tipe === 'panjang' ? <textarea rows={k.baris} maxlength={k.maks} required={k.wajib} {...umum}>{nilai}</textarea>
        : k.tipe === 'pilih' ? <select required={k.wajib} {...umum}>{!k.wajib && <option value="">Pilih</option>}{k.pilihan!.map(([v, l]) => <option value={v} selected={v === nilai}>{l}</option>)}</select>
        : k.tipe === 'foto' ? (
          <div class="foto-isian" data-foto>
            {nilai ? <img src={`/foto/s/${nilai}`} alt="Foto saat ini" /> : <div class="foto-kosong">Belum ada foto</div>}
            <div>
              <input type="file" accept="image/jpeg,image/png,image/webp" required={k.wajib && !nilai} {...umum} />
              <input type="file" name={`${k.nama}__kecil`} hidden tabindex={-1} aria-hidden="true" />
              <p class="petunjuk" data-status aria-live="polite">JPG, PNG, atau WebP. Foto dikecilkan otomatis dan data lokasinya dihapus.</p>
              {nilai && !k.wajib && <label class="hapus-foto"><input type="checkbox" name={`${k.nama}__hapus`} value="1" />Hapus foto ini</label>}
            </div>
          </div>
        ) : <input type={{ teks: 'text', tanggal: 'date', angka: 'number', email: 'email', tautan: 'url' }[k.tipe]} value={nilai} maxlength={k.maks} required={k.wajib} placeholder={k.tipe === 'tautan' ? 'https://' : undefined} {...umum} />}
      {galat && <p class="galat" id={`${id}-g`}>{galat}</p>}
    </div>
  );
}
