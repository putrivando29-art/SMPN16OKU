import { raw } from 'hono/html';
import type { Child } from 'hono/jsx';
import { type Atur, tanggalPanjang } from '../shared/umum.tsx';
import type { Baris } from '../shared/skema.ts';
import { VERSI } from '../shared/versi.ts';

const NAV: [string, string][] = [
  ['/', 'Beranda'], ['/profil', 'Profil'], ['/guru', 'Guru'], ['/fasilitas', 'Fasilitas'], ['/berita', 'Berita'],
  ['/prestasi', 'Prestasi'], ['/galeri', 'Galeri'], ['/kontak', 'Kontak'],
];

export function Halaman(p: { atur: Atur; path: string; judul?: string; deskripsi?: string; foto?: string; asal: string; children?: Child }) {
  const nama = p.atur.nama || 'SMP Negeri 16 OKU';
  const judul = p.judul ? `${p.judul} | ${nama}` : `${nama}, Kecamatan Lengkiti`;
  const desk = p.deskripsi || p.atur.pengantar || `Website ${nama}. ${p.atur.alamat ?? ''}`;
  const aktif = (h: string) => (h === '/' ? p.path === '/' : p.path.startsWith(h));
  const sosial = ([['instagram', 'Instagram'], ['facebook', 'Facebook'], ['youtube', 'YouTube']] as const).filter(([k]) => p.atur[k]);
  return (
    <>
      {raw('<!doctype html>')}
      <html lang="id">
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
          <title>{judul}</title>
          <meta name="description" content={desk.slice(0, 200)} />
          <meta name="theme-color" content="#12305C" />
          <meta property="og:title" content={judul} />
          <meta property="og:description" content={desk.slice(0, 200)} />
          <meta property="og:type" content="website" />
          <meta property="og:url" content={p.asal + p.path} />
          {p.foto && <meta property="og:image" content={`${p.asal}/foto/l/${p.foto}`} />}
          <link rel="canonical" href={p.asal + p.path} />
          <link rel="icon" href="/aset/ikon.svg" type="image/svg+xml" />
          <link rel="preload" href="/aset/alegreya-sans-800.woff2" as="font" type="font/woff2" crossorigin="" />
          <link rel="stylesheet" href={`/aset/gaya.css?v=${VERSI}`} />
          <script type="module" src={`/aset/klien.js?v=${VERSI}`}></script>
        </head>
        <body>
          <a class="lompat" href="#isi">Langsung ke isi</a>
          <div class="pita"><div class="wadah"><span>Desa Tanjung Lengkayap, Kecamatan Lengkiti, Ogan Komering Ulu</span>{p.atur.telepon ? <a href={`tel:${p.atur.telepon.replace(/[^\d+]/g, '')}`}>{p.atur.telepon}</a> : <a href="/kontak">Kontak sekolah</a>}</div></div>
          <header class="kepala">
            <div class="wadah">
              <a class="merek" href="/"><img src="/aset/ikon.svg" width="46" height="46" alt="" /><span>{nama}</span></a>
              <button class="tombol-menu" type="button" aria-expanded="false" aria-controls="menu">Menu</button>
              <nav id="menu" aria-label="Menu utama">
                <ul>
                  {NAV.map(([h, l]) => <li><a href={h} aria-current={aktif(h) ? 'page' : undefined}>{l}</a></li>)}
                  <li><a class="nav-spmb" href="/spmb" aria-current={aktif('/spmb') ? 'page' : undefined}>SPMB</a></li>
                </ul>
              </nav>
            </div>
          </header>
          <main id="isi">{p.children}</main>
          <footer class="kaki">
            <div class="wadah">
              <div class="kaki-merek">
                <img src="/aset/logo.svg" width="120" height="119" alt={`Logo ${nama}`} loading="lazy" />
                <div><strong>{nama}</strong><p>{p.atur.alamat}</p>{p.atur.npsn && <p>NPSN {p.atur.npsn}</p>}</div>
              </div>
              <ul class="kaki-tautan">
                {NAV.slice(1).map(([h, l]) => <li><a href={h}>{l}</a></li>)}
                <li><a href="/spmb">Info SPMB (PPDB)</a></li>
                {sosial.map(([k, l]) => <li><a href={p.atur[k]} rel="noopener" target="_blank">{l}</a></li>)}
              </ul>
            </div>
          </footer>
          <div class="toast" role="status" aria-live="polite"></div>
        </body>
      </html>
    </>
  );
}

export function Foto(p: { foto?: string | number; alt: string; petunjuk: string; ukuran?: string; segera?: boolean; kelas?: string }) {
  const f = String(p.foto ?? '');
  if (!f && !p.petunjuk) return <div class={`foto polos ${p.kelas ?? ''}`}><img src="/aset/ikon.svg" width="88" height="88" alt="" loading="lazy" /></div>;
  if (!f)
    return (
      <div class={`foto kosong ${p.kelas ?? ''}`}>
        <svg viewBox="0 0 48 40" width="48" height="40" aria-hidden="true"><path d="M4 8h10l4-5h12l4 5h10v28H4z M24 13a9 9 0 1 0 .01 0" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" /></svg>
        <span>{p.petunjuk}</span>
      </div>
    );
  return (
    <div class={`foto ${p.kelas ?? ''}`}>
      <img src={`/foto/l/${f}`} srcset={`/foto/s/${f} 640w, /foto/l/${f} 1600w`} sizes={p.ukuran ?? '(min-width: 900px) 33vw, 100vw'}
        alt={p.alt} loading={p.segera ? 'eager' : 'lazy'} fetchpriority={p.segera ? 'high' : 'auto'} decoding="async" />
    </div>
  );
}

/** Garis atap segi lima dari bentuk logo. Digambar sekali saat halaman dibuka. */
export const GarisAtap = () => (
  <svg class="garis-atap" viewBox="0 0 400 300" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
    <path pathLength="1" d="M0 104 200 40 400 104V300" /><path pathLength="1" d="M0 72 200 8 400 72" /><path pathLength="1" class="oranye" d="M0 136 200 72 400 136" />
  </svg>
);

export function KosongBesar(p: { judul: string; children?: Child }) {
  return <div class="kosong-besar"><img src="/aset/ikon.svg" width="112" height="112" alt="" /><div><h2>{p.judul}</h2><p>{p.children}</p><a class="tombol garis" href="/">Kembali ke beranda</a></div></div>;
}

/** Piala dengan api obor dari logo sekolah. */
export const Piala = () => (
  <svg class="piala-gambar" viewBox="0 0 200 216" aria-hidden="true">
    <g fill="none" stroke-linecap="round" stroke-linejoin="round">
      <g class="p-telinga"><path d="M54 46H31c-8 0-11 6-10 14 3 25 18 39 40 41M146 46h23c8 0 11 6 10 14-3 25-18 39-40 41" stroke="#2A1A14" stroke-width="21" /><path d="M54 46H31c-8 0-11 6-10 14 3 25 18 39 40 41M146 46h23c8 0 11 6 10 14-3 25-18 39-40 41" stroke="#FFC93C" stroke-width="11" /></g>
    </g>
    <g stroke="#2A1A14" stroke-width="5" stroke-linejoin="round">
      <path d="M88 128h24l7 36H81z" fill="#FFC93C" /><path d="M66 160h68v15H66z" fill="#FFFAF0" /><path d="M49 175h102l5 33H44z" fill="#F07A1A" />
      <path d="M48 24h104v46c0 42-20 66-52 66S48 112 48 70z" fill="#FFC93C" /><path d="M42 14h116v15H42z" fill="#FFFAF0" />
      <g class="p-api"><path d="M100 44c13 16 21 28 21 41a21 21 0 0 1-42 0c0-13 8-25 21-41z" fill="#F07A1A" /></g>
    </g>
    <path class="p-api" d="M100 74c6 8 9 12 9 18a9 9 0 0 1-18 0c0-6 3-10 9-18z" fill="#FFFAF0" /><path d="M61 42v28c0 14 3 25 8 34" fill="none" stroke="#FFFAF0" stroke-width="6" stroke-linecap="round" />
    <text x="100" y="199" text-anchor="middle" fill="#2A1A14" font-size="20" font-weight="800">16 OKU</text>
  </svg>
);

/** Foto terbaru bergantian di kepala halaman galeri. */
export function Putar({ data }: { data: Baris[] }) {
  if (!data.length) return <div class="putar"><Foto alt="" petunjuk="Foto dari galeri akan bergantian di sini" /></div>;
  return (
    <div class="putar" data-putar>
      <div class="foto">{data.map((g, i) => <img class={i ? '' : 'kini'} src={`/foto/s/${g.foto}`} alt={String(g.judul)} loading={i ? 'lazy' : 'eager'} aria-hidden={i ? 'true' : undefined} />)}</div>
      {data.length > 1 && <button type="button" class="jeda" hidden>Jeda</button>}
    </div>
  );
}

export const Kosong = ({ children }: { children?: Child }) => <p class="belum">{children}</p>;

export function KepalaHalaman(p: { judul: string; hias?: Child; children?: Child }) {
  return <div class="kepala-halaman"><div class={`wadah ${p.hias ? 'berhias' : ''}`}><div><p class="jejak"><a href="/">Beranda</a> <span aria-hidden="true">/</span> {p.judul}</p><h1>{p.judul}</h1>{p.children}</div>{p.hias}</div></div>;
}

export function KartuBerita({ b }: { b: Baris }) {
  return (
    <li>
      <a class="kartu" href={`/berita/${b.slug}`}>
        <Foto foto={b.foto} alt="" petunjuk="" />
        <div class="kartu-isi">
          <p class="meta">{b.jenis === 'pengumuman' && <b>Pengumuman</b>}<time datetime={String(b.tanggal)}>{tanggalPanjang(String(b.tanggal))}</time></p>
          <h3>{b.judul}</h3>
          {b.ringkasan && <p>{b.ringkasan}</p>}
        </div>
      </a>
    </li>
  );
}

export function DaftarBerita(p: { data: Baris[]; q: string; jenis: string; hal: number; lagi: boolean }) {
  const url = (hal: number) => {
    const u = new URLSearchParams();
    if (p.q) u.set('q', p.q);
    if (p.jenis) u.set('jenis', p.jenis);
    if (hal > 1) u.set('hal', String(hal));
    return `/berita${u.size ? `?${u}` : ''}`;
  };
  if (!p.data.length)
    return p.q || p.jenis || p.hal > 1
      ? <Kosong>Tidak ada berita yang cocok. <a href="/berita">Tampilkan semua berita</a></Kosong>
      : <KosongBesar judul="Belum ada berita">Kabar kegiatan dan pengumuman sekolah akan tampil di halaman ini.</KosongBesar>;
  return (
    <>
      <ul class="kisi" data-bertahap>{p.data.map((b) => <KartuBerita b={b} />)}</ul>
      {(p.hal > 1 || p.lagi) && (
        <nav class="halaman" aria-label="Halaman berita">
          {p.hal > 1 && <a class="tombol garis" href={url(p.hal - 1)}>Lebih baru</a>}
          <span>Halaman {p.hal}</span>
          {p.lagi && <a class="tombol garis" href={url(p.hal + 1)}>Lebih lama</a>}
        </nav>
      )}
    </>
  );
}
