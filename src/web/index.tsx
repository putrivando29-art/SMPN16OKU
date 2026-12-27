import { Hono, type Context } from 'hono';
import { raw } from 'hono/html';
import type { Baris, Env } from '../shared/skema.ts';
import { type Atur, Teks, barisIsi, hariIni, headerAman, keAtur, kirimFoto, tanggalPanjang } from '../shared/umum.tsx';
import { LAMBANG } from './lambang.ts';
import { DaftarBerita, Foto, Halaman, KartuBerita, GarisAtap, KepalaHalaman, Kosong, KosongBesar, LOGO, Putar } from './bagian.tsx';

type C = Context<{ Bindings: Env }>;
const app = new Hono<{ Bindings: Env }>();

app.use(headerAman([
  "default-src 'none'", "script-src 'self'", "style-src 'self'", "img-src 'self' data:", "font-src 'self'",
  "connect-src 'self'", 'frame-src https://www.google.com', "form-action 'self'", "base-uri 'none'", "frame-ancestors 'none'",
].join('; ')));

const SQL_ATUR = 'SELECT kunci, nilai FROM pengaturan';

/** Mengambil pengaturan dan data halaman dalam satu perjalanan ke database. */
async function ambil(c: C, ...sql: (string | D1PreparedStatement)[]): Promise<[Atur, ...Baris[][]]> {
  const hasil = await c.env.DB.batch<any>([SQL_ATUR, ...sql].map((s) => (typeof s === 'string' ? c.env.DB.prepare(s) : s)));
  return [keAtur(hasil[0].results), ...hasil.slice(1).map((h) => h.results as Baris[])];
}
const dasar = (c: C) => ({ path: c.req.path, asal: new URL(c.req.url).origin });
const kepsek = (a: Atur) => a.kepsek_nama || 'Nama kepala sekolah belum diisi';
/** Tahun diambil dari SK pendirian, jadi tidak ada angka yang ditulis dua kali. */
const berdiri = (a: Atur) => /(?:19|20)\d{2}(?!.*(?:19|20)\d{2})/.exec(a.sk_pendirian ?? '')?.[0];
const PINTAS: [string, string, string, string][] = [
  ['/spmb', 'Info SPMB', 'Syarat, jalur, dan jadwal', 'M8 6h16v22H8z M12 3h8v6h-8z M12 15h8 M12 20h8'],
  ['/guru', 'Guru dan staf', 'Pengajar dan mata pelajaran', 'M12 15a5 5 0 1 0-.01 0z M3 28c0-6 4-9 9-9s9 3 9 9z M21 15a4.500 4.500 0 1 0-1-8.500 M24 19c3 1 5 4 5 9'],
  ['/berita', 'Berita', 'Kabar dan pengumuman', 'M4 6h20v20H7a3 3 0 0 1-3-3z M24 12h4v11a3 3 0 0 1-3 3 M9 11h10 M9 16h10 M9 21h6'],
  ['/kontak', 'Lokasi', 'Alamat, peta, dan kontak', 'M16 29s10-9 10-16a10 10 0 0 0-20 0c0 7 10 16 10 16z M16 17a4 4 0 1 0-.01 0z'],
];
const JALUR: [string, string][] = [
  ['Domisili', 'Berdasarkan wilayah tempat tinggal calon murid.'],
  ['Afirmasi', 'Untuk keluarga ekonomi tidak mampu dan penyandang disabilitas.'],
  ['Prestasi', 'Berdasarkan prestasi akademik atau nonakademik.'],
  ['Mutasi', 'Untuk calon murid yang pindah mengikuti tugas orang tua atau wali.'],
];
/** "Mengajar sejak 2010 (16 tahun)". Mengembalikan null bila tahunnya kosong atau tidak masuk akal. */
function sejak(kata: string, tahun: unknown) {
  const t = Number(tahun), kini = Number(hariIni().slice(0, 4));
  if (!Number.isInteger(t) || t < 1950 || t > kini) return null;
  return `${kata} sejak ${t}${kini > t ? ` (${kini - t} tahun)` : ''}`;
}
const STATUS: Record<string, string> = { belum: 'Jadwal belum diumumkan', buka: 'Pendaftaran sedang dibuka', tutup: 'Pendaftaran sudah ditutup' };
const lokasi = (a: Atur) => a.peta || `${a.nama}, ${a.alamat}`;

app.get('/foto/*', kirimFoto);

app.get('/', async (c) => {
  const [a, berita, umum, fasilitas, prestasi, galeri] = await ambil(c,
    "SELECT * FROM berita WHERE terbit = 1 AND jenis = 'berita' ORDER BY tanggal DESC, id DESC LIMIT 4",
    "SELECT slug, judul, tanggal FROM berita WHERE terbit = 1 AND jenis = 'pengumuman' ORDER BY tanggal DESC, id DESC LIMIT 3",
    'SELECT * FROM fasilitas WHERE terbit = 1 ORDER BY urutan, nama LIMIT 5',
    'SELECT * FROM prestasi WHERE terbit = 1 ORDER BY tahun DESC, id DESC LIMIT 4',
    'SELECT * FROM galeri WHERE terbit = 1 ORDER BY tanggal DESC, id DESC LIMIT 5');
  const [utama, ...lain] = berita;
  return c.html(
    <Halaman atur={a} {...dasar(c)} foto={a.foto_beranda}>
      <section class="hero">
        <div class="wadah">
          <div class="hero-teks">
            <h1>{(a.nama || 'SMP Negeri 16 OKU').split(' ').map((k) => <><span class="kata"><span>{k}</span></span>{' '}</>)}</h1>
            <p>{a.pengantar || 'Sekolah menengah pertama negeri di Desa Tanjung Lengkayap, Kecamatan Lengkiti, Kabupaten Ogan Komering Ulu.'}</p>
            <div class="aksi">
              <a class="tombol" data-magnet href="/spmb">Lihat info SPMB</a>
              <a class="tombol garis" href="/profil">Kenali sekolah</a>
            </div>
          </div>
          <div class="hero-foto">
            <GarisAtap />
            <div data-paralaks><Foto foto={a.foto_beranda} alt={`Gedung ${a.nama}`} petunjuk="Letakkan foto gedung sekolah di sini" ukuran="(min-width: 900px) 50vw, 100vw" segera /></div>
            {raw(LAMBANG)}
          </div>
        </div>
      </section>

      <nav class="wadah pintas" aria-label="Akses cepat">
        <ul>{PINTAS.map(([h, judul, ket, d]) => (
          <li><a href={h}><svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true"><path d={d} /></svg><span><b>{judul}</b>{ket}</span></a></li>
        ))}</ul>
      </nav>

      <section class="bagian sambutan" data-muncul>
        <div class="wadah">
          <div class="bingkai" data-miring><Foto kelas="potret" foto={a.kepsek_foto} alt={`Foto ${kepsek(a)}`} petunjuk="Letakkan foto kepala sekolah di sini" ukuran="(min-width: 900px) 340px, 80vw" /></div>
          <div>
            <h2>Sambutan kepala sekolah</h2>
            {a.sambutan
              ? <blockquote>{potong(a.sambutan, 320)}</blockquote>
              : <p class="belum besar">Isi sambutan belum ditulis.</p>}
            <p class="nama">{kepsek(a)}</p>
            {sejak('Menjabat', a.kepsek_mulai) && <p class="meta">{sejak('Menjabat', a.kepsek_mulai)}</p>}
            <a class="tautan-tebal" href="/profil#sambutan">Buka halaman profil</a>
            <dl class="fakta">
              {berdiri(a) && <div><dt>Tahun berdiri</dt><dd>{berdiri(a)}</dd></div>}
              {a.status_sekolah && <div><dt>Status sekolah</dt><dd>{a.status_sekolah}</dd></div>}
              {a.akreditasi && <div><dt>Akreditasi</dt><dd>{a.akreditasi}</dd></div>}
              {a.npsn && <div><dt>NPSN</dt><dd>{a.npsn}</dd></div>}
            </dl>
          </div>
        </div>
      </section>

      <section class="bagian lembut" data-muncul>
        <div class="wadah kabar">
          <div>
            <div class="judul-baris"><h2>Berita sekolah</h2><a href="/berita">Semua berita</a></div>
            {utama ? (
              <ul class={`berita-beranda ${lain.length ? '' : 'tunggal'}`} data-bertahap><KartuBerita b={utama} />{lain.map((b) => <KartuBerita b={b} />)}</ul>
            ) : (
              <div class="berita-kosong"><Foto petunjuk="Letakkan foto berita di sini" alt="" /><p class="belum">Belum ada berita. Berita pertama akan tampil di sini.</p></div>
            )}
          </div>
          <aside class="papan" aria-labelledby="j-umum">
            <h2 id="j-umum">Pengumuman</h2>
            {umum.length
              ? <ul>{umum.map((u) => <li><a href={`/berita/${u.slug}`}><time datetime={String(u.tanggal)}>{tanggalPanjang(String(u.tanggal))}</time><span>{u.judul}</span></a></li>)}</ul>
              : <p>Belum ada pengumuman.</p>}
            <a class="tombol garis" href="/berita?jenis=pengumuman">Semua pengumuman</a>
          </aside>
        </div>
      </section>

      <section class="bagian gelap atap" data-muncul>
        <div class="wadah">
          <div class="judul-baris"><div><h2>Fasilitas</h2><p>Ruang dan sarana yang dipakai siswa untuk belajar dan berkegiatan.</p></div><a href="/fasilitas">Semua fasilitas</a></div>
          <ul class={`ruang ${fasilitas.length ? '' : 'contoh'}`} data-bertahap>
            {(fasilitas.length ? fasilitas : Array.from({ length: 3 }, () => null)).map((f) => (
              <li><Foto foto={f?.foto} alt="" petunjuk={`Letakkan foto ${f?.nama ?? 'fasilitas'} di sini`} />{f && <h3>{f.nama}</h3>}</li>
            ))}
          </ul>
          {!fasilitas.length && <p class="belum">Data fasilitas belum diisi.</p>}
        </div>
      </section>

      <section class="bagian" data-muncul>
        <div class="wadah prestasi-beranda">
          <div><h2>Prestasi</h2><p>Lomba dan penghargaan yang diraih siswa dan sekolah.</p><a class="tombol gelap" href="/prestasi">Semua prestasi</a></div>
          {prestasi.length ? <DaftarPrestasi data={prestasi} /> : <div class="piala"><img src={LOGO} width="88" height="88" alt="" loading="lazy" /><p class="belum">Data prestasi belum diisi.</p></div>}
        </div>
      </section>

      <section class="bagian lembut" data-muncul>
        <div class="wadah">
          <div class="judul-baris"><h2>Galeri kegiatan</h2><a href="/galeri">Buka galeri</a></div>
          <ul class={`galeri-beranda ${galeri.length && galeri.length < 5 ? 'sedikit' : ''}`} data-bertahap>
            {(galeri.length ? galeri : Array.from({ length: 5 }, () => null)).map((g) => (
              <li><Foto foto={g?.foto} alt={String(g?.judul ?? '')} petunjuk="Letakkan foto kegiatan di sini" /></li>
            ))}
          </ul>
        </div>
      </section>

      <section class="ajak">
        <div class="wadah">
          <div>
            <h2>Penerimaan murid baru</h2>
            <p>{STATUS[a.spmb_status] ?? STATUS.belum}{a.spmb_tahun && `, tahun ajaran ${a.spmb_tahun}`}.</p>
            <a class="tombol" data-magnet href="/spmb">Baca syarat dan alur</a>
          </div>
          <dl data-bertahap>{JALUR.map(([k, v]) => <div><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        </div>
      </section>
    </Halaman>,
  );
});

const potong = (t: string, n: number) => {
  const bersih = t.replace(/^(## |- )/gm, '').replace(/\s+/g, ' ').trim();
  return bersih.length <= n ? bersih : `${bersih.slice(0, bersih.lastIndexOf(' ', n))} ...`;
};

function DaftarPrestasi({ data, rinci }: { data: Baris[]; rinci?: boolean }) {
  return (
    <ul class="prestasi" data-bertahap>
      {data.map((p) => (
        <li>
          <span class="tahun">{p.tahun}</span>
          <div><h3>{p.judul}</h3><p>{[p.peraih, p.tingkat && `Tingkat ${p.tingkat}`].filter(Boolean).join(', ')}</p>{rinci && p.keterangan && <p>{p.keterangan}</p>}</div>
          {rinci && p.foto && <Foto foto={p.foto} alt={String(p.judul)} petunjuk="" ukuran="220px" />}
        </li>
      ))}
    </ul>
  );
}

app.get('/profil', async (c) => {
  const [a] = await ambil(c);
  const identitas = [['Nama', a.nama], ['NPSN', a.npsn], ['Status', a.status_sekolah], ['Akreditasi', a.akreditasi], ['SK pendirian', a.sk_pendirian], ['Kurikulum', a.kurikulum], ['Alamat', a.alamat]];
  const misi = barisIsi(a.misi);
  return c.html(
    <Halaman atur={a} {...dasar(c)} judul="Profil sekolah" foto={a.foto_profil}>
      <KepalaHalaman judul="Profil sekolah" gambar="gedung"><p>Sejarah, visi misi, dan sambutan kepala sekolah.</p><nav class="daftar-isi" aria-label="Isi halaman"><a href="#tentang">Tentang</a><a href="#visi-misi">Visi dan misi</a><a href="#sambutan">Sambutan</a></nav></KepalaHalaman>
      <section class="bagian" id="tentang">
        <div class="wadah dua">
          <div class="teks">
            <h2>Tentang sekolah</h2>
            {a.sejarah ? <Teks isi={a.sejarah} /> : <Kosong>Sejarah dan gambaran sekolah belum ditulis.</Kosong>}
            <Foto foto={a.foto_profil} alt={`Lingkungan ${a.nama}`} petunjuk="Letakkan foto lingkungan sekolah di sini" ukuran="(min-width: 900px) 60vw, 100vw" />
          </div>
          <dl class="identitas">{identitas.map(([k, v]) => <div><dt>{k}</dt><dd>{v || <span class="belum">Belum diisi</span>}</dd></div>)}</dl>
        </div>
      </section>
      <section class="bagian gelap atap" id="visi-misi" data-muncul>
        <div class="wadah visi">
          <div><h2>Visi</h2>{a.visi ? <p class="visi-teks">{a.visi}</p> : <Kosong>Visi belum diisi.</Kosong>}</div>
          <div><h2>Misi</h2>{misi.length ? <ol>{misi.map((m) => <li>{m}</li>)}</ol> : <Kosong>Misi belum diisi.</Kosong>}</div>
        </div>
      </section>
      <section class="sambutan" id="sambutan" data-muncul>
        <div class="wadah">
          <div><Foto kelas="potret" foto={a.kepsek_foto} alt={`Foto ${kepsek(a)}`} petunjuk="Letakkan foto kepala sekolah di sini" ukuran="(min-width: 900px) 340px, 80vw" /><p class="nama">{kepsek(a)}</p><p class="meta">{sejak('Menjabat', a.kepsek_mulai) ?? 'Tahun mulai menjabat belum diisi'}</p><p>{a.kepsek_tentang || <span class="belum">Deskripsi singkat belum diisi.</span>}</p></div>
          <div class="teks"><h2>Sambutan kepala sekolah</h2>{a.sambutan ? <Teks isi={a.sambutan} /> : <Kosong>Isi sambutan belum ditulis.</Kosong>}</div>
        </div>
      </section>
    </Halaman>,
  );
});

app.get('/guru', async (c) => {
  const [a, guru] = await ambil(c, 'SELECT * FROM guru WHERE terbit = 1 ORDER BY urutan, nama');
  return c.html(
    <Halaman atur={a} {...dasar(c)} judul="Data guru">
      <KepalaHalaman judul="Guru dan staf" gambar="kelas"><p>Pengajar dan tenaga kependidikan yang mendampingi siswa setiap hari.</p></KepalaHalaman>
      <section class="bagian"><div class="wadah">
        {!guru.length && <p class="belum besar">Data guru belum diisi.</p>}
        <ul class="guru" data-bertahap>
          {guru.length
            ? guru.map((g) => <li data-miring><Foto kelas="potret" foto={g.foto} alt={`Foto ${g.nama}`} petunjuk="Letakkan foto guru di sini" ukuran="(min-width: 900px) 25vw, 50vw" /><h2>{g.nama}</h2><p class="jabatan">{[g.jabatan, g.mapel].filter(Boolean).join(', ')}</p>{sejak('Mengajar', g.mulai) && <p>{sejak('Mengajar', g.mulai)}</p>}{g.pendidikan && <p>{g.pendidikan}</p>}{g.tentang && <p class="tentang">{g.tentang}</p>}</li>)
            : Array.from({ length: 4 }, () => <li><Foto kelas="potret" alt="" petunjuk="Letakkan foto guru di sini" /><h2>Nama guru</h2><p class="jabatan">Jabatan dan mata pelajaran</p><p>Lama mengajar</p><p>Pendidikan terakhir</p><p class="tentang">Deskripsi singkat</p></li>)}
        </ul>
      </div></section>
    </Halaman>,
  );
});

app.get('/fasilitas', async (c) => {
  const [a, data] = await ambil(c, 'SELECT * FROM fasilitas WHERE terbit = 1 ORDER BY urutan, nama');
  return c.html(
    <Halaman atur={a} {...dasar(c)} judul="Fasilitas sekolah">
      <KepalaHalaman judul="Fasilitas sekolah" gambar="ruang"><p>Ruang dan sarana yang dipakai siswa untuk belajar dan berkegiatan.</p></KepalaHalaman>
      <section class="bagian"><div class="wadah">
        {data.length
          ? <ul class="fasilitas">{data.map((f) => <li data-muncul><Foto foto={f.foto} alt={String(f.nama)} petunjuk={`Letakkan foto ${f.nama} di sini`} ukuran="(min-width: 900px) 55vw, 100vw" /><div><h2>{f.nama}</h2>{f.keterangan && <p>{f.keterangan}</p>}</div></li>)}</ul>
          : <><p class="belum besar">Data fasilitas belum diisi.</p><ul class="kisi">{Array.from({ length: 3 }, () => <li><Foto alt="" petunjuk="Letakkan foto fasilitas di sini" /></li>)}</ul></>}
      </div></section>
    </Halaman>,
  );
});

const PER_HAL = 9;
app.get('/berita', async (c) => {
  const q = (c.req.query('q') ?? '').trim().slice(0, 80);
  const jenis = ['berita', 'pengumuman'].includes(c.req.query('jenis') ?? '') ? c.req.query('jenis')! : '';
  const hal = Math.min(500, Math.max(1, Number.parseInt(c.req.query('hal') ?? '1', 10) || 1));
  const pola = `%${q.replace(/[\\%_]/g, '\\$&')}%`;
  const [a, baris] = await ambil(c, c.env.DB.prepare(
    `SELECT id, slug, judul, jenis, ringkasan, foto, tanggal FROM berita
     WHERE terbit = 1 AND (?1 = '' OR jenis = ?1) AND (judul LIKE ?2 ESCAPE '\\' OR ringkasan LIKE ?2 ESCAPE '\\' OR isi LIKE ?2 ESCAPE '\\')
     ORDER BY tanggal DESC, id DESC LIMIT ?3 OFFSET ?4`).bind(jenis, pola, PER_HAL + 1, (hal - 1) * PER_HAL));
  const daftar = <DaftarBerita data={baris.slice(0, PER_HAL)} lagi={baris.length > PER_HAL} {...{ q, jenis, hal }} />;
  if (c.req.query('potongan')) return c.html(daftar);
  return c.html(
    <Halaman atur={a} {...dasar(c)} judul="Berita dan pengumuman">
      <KepalaHalaman judul="Berita dan pengumuman" gambar="koran">
        <form class="cari" action="/berita" role="search">
          <label for="q">Cari berita</label>
          <input id="q" name="q" type="search" value={q} maxlength={80} />
          <label for="jenis">Jenis</label>
          <select id="jenis" name="jenis">{[['', 'Semua'], ['berita', 'Berita'], ['pengumuman', 'Pengumuman']].map(([v, l]) => <option value={v} selected={v === jenis}>{l}</option>)}</select>
          <button class="tombol">Cari</button>
        </form>
      </KepalaHalaman>
      <section class="bagian"><div class="wadah" id="hasil" aria-live="polite">{daftar}</div></section>
    </Halaman>,
  );
});

app.get('/berita/:slug', async (c) => {
  const [a, [b], lain] = await ambil(c,
    c.env.DB.prepare('SELECT * FROM berita WHERE slug = ? AND terbit = 1').bind(c.req.param('slug')),
    c.env.DB.prepare('SELECT slug, judul, tanggal FROM berita WHERE terbit = 1 AND slug <> ? ORDER BY tanggal DESC, id DESC LIMIT 4').bind(c.req.param('slug')));
  if (!b) return c.notFound();
  return c.html(
    <Halaman atur={a} {...dasar(c)} judul={String(b.judul)} deskripsi={String(b.ringkasan)} foto={String(b.foto)}>
      <article class="artikel wadah">
        <a href="/berita">Semua berita</a>
        <h1>{b.judul}</h1>
        <p class="meta">{b.jenis === 'pengumuman' && <b>Pengumuman</b>}<time datetime={String(b.tanggal)}>{tanggalPanjang(String(b.tanggal))}</time></p>
        {b.foto && <Foto foto={b.foto} alt={String(b.judul)} petunjuk="" ukuran="(min-width: 900px) 800px, 100vw" segera />}
        <div class="teks"><Teks isi={String(b.isi)} /></div>
        {lain.length > 0 && <aside class="umum"><h2>Berita lain</h2><ul>{lain.map((u) => <li><a href={`/berita/${u.slug}`}><time datetime={String(u.tanggal)}>{tanggalPanjang(String(u.tanggal))}</time><span>{u.judul}</span></a></li>)}</ul></aside>}
      </article>
    </Halaman>,
  );
});

app.get('/prestasi', async (c) => {
  const [a, data] = await ambil(c, 'SELECT * FROM prestasi WHERE terbit = 1 ORDER BY tahun DESC, id DESC');
  return c.html(
    <Halaman atur={a} {...dasar(c)} judul="Prestasi sekolah">
      <KepalaHalaman judul="Prestasi sekolah" gambar="piala"><p>Lomba dan penghargaan yang diraih siswa dan sekolah.</p></KepalaHalaman>
      <section class="bagian"><div class="wadah">{data.length ? <DaftarPrestasi data={data} rinci /> : <KosongBesar judul="Data prestasi belum diisi">Lomba dan penghargaan yang diraih siswa akan tampil di halaman ini.</KosongBesar>}</div></section>
    </Halaman>,
  );
});

app.get('/galeri', async (c) => {
  const [a, data] = await ambil(c, 'SELECT * FROM galeri WHERE terbit = 1 ORDER BY tanggal DESC, id DESC LIMIT 200');
  return c.html(
    <Halaman atur={a} {...dasar(c)} judul="Galeri kegiatan">
      <KepalaHalaman judul="Galeri kegiatan" hias={<Putar data={data.slice(0, 6)} />} />
      <section class="bagian"><div class="wadah">
        {!data.length && <p class="belum besar">Foto kegiatan belum diunggah.</p>}
        <ul class="galeri" data-bertahap>
          {data.length
            ? data.map((g) => (
                <li><a href={`/foto/l/${g.foto}`} data-galeri data-judul={String(g.judul)} data-ket={[tanggalPanjang(String(g.tanggal)), g.keterangan].filter(Boolean).join('. ')}>
                  <Foto foto={g.foto} alt={String(g.judul)} petunjuk="" /><span>{g.judul}</span>
                </a></li>))
            : Array.from({ length: 6 }, () => <li><Foto alt="" petunjuk="Letakkan foto kegiatan di sini" /></li>)}
        </ul>
      </div></section>
      <dialog class="lihat" aria-label="Foto kegiatan"><img alt="" /><p></p><div><button type="button" class="tombol garis" data-geser="-1">Sebelumnya</button><button type="button" class="tombol garis" data-geser="1">Berikutnya</button><button type="button" class="tombol" data-tutup>Tutup</button></div></dialog>
    </Halaman>,
  );
});

app.get('/spmb', async (c) => {
  const [a] = await ambil(c);
  const alur = barisIsi(a.spmb_alur);
  const status = a.spmb_status in STATUS ? a.spmb_status : 'belum';
  return c.html(
    <Halaman atur={a} {...dasar(c)} judul="Info SPMB (PPDB)" deskripsi={`Informasi penerimaan murid baru ${a.nama}.`}>
      <KepalaHalaman judul="Penerimaan murid baru" gambar="formulir">
        <p>Sejak 2025 PPDB berganti nama menjadi SPMB, Sistem Penerimaan Murid Baru.</p>
        <p class={`status ${status}`}><b>{STATUS[status]}</b>{a.spmb_tahun && <span>Tahun ajaran {a.spmb_tahun}</span>}</p>
        {status === 'buka' && a.spmb_tautan && <a class="tombol" href={a.spmb_tautan} target="_blank" rel="noopener">Buka situs pendaftaran</a>}
      </KepalaHalaman>
      <section class="bagian"><div class="wadah dua">
        <div class="teks">
          <h2>Jadwal</h2>{a.spmb_jadwal ? <Teks isi={a.spmb_jadwal} /> : <Kosong>Jadwal belum diisi.</Kosong>}
          <h2>Syarat dan berkas</h2>{a.spmb_syarat ? <Teks isi={a.spmb_syarat} /> : <Kosong>Syarat belum diisi.</Kosong>}
          <h2>Alur pendaftaran</h2>{alur.length ? <ol>{alur.map((l) => <li>{l}</li>)}</ol> : <Kosong>Alur belum diisi.</Kosong>}
        </div>
        <aside class="jalur">
          <h2>Empat jalur penerimaan</h2>
          <dl>
            {JALUR.map(([k, v]) => <div><dt>{k}</dt><dd>{v}</dd></div>)}
          </dl>
          <p>Dasar: <a href="https://id.wikisource.org/wiki/Peraturan_Menteri_Pendidikan_Dasar_dan_Menengah_Republik_Indonesia_Nomor_3_Tahun_2025" target="_blank" rel="noopener">Permendikdasmen Nomor 3 Tahun 2025</a>. Kuota tiap jalur mengikuti ketentuan pemerintah daerah.</p>
        </aside>
      </div></section>
    </Halaman>,
  );
});

app.get('/kontak', async (c) => {
  const [a] = await ambil(c);
  const cari = encodeURIComponent(lokasi(a));
  return c.html(
    <Halaman atur={a} {...dasar(c)} judul="Kontak dan lokasi">
      <KepalaHalaman judul="Kontak dan lokasi" gambar="peta"><p>Alamat, nomor yang bisa dihubungi, dan peta menuju sekolah.</p></KepalaHalaman>
      <section class="bagian"><div class="wadah dua kontak">
        <dl>
          <div><dt>Alamat</dt><dd>{a.alamat}<br /><button type="button" class="tombol garis" data-salin={a.alamat}>Salin alamat</button></dd></div>
          <div><dt>Telepon</dt><dd>{a.telepon ? <a href={`tel:${a.telepon.replace(/[^\d+]/g, '')}`}>{a.telepon}</a> : <span class="belum">Belum diisi</span>}</dd></div>
          <div><dt>Email</dt><dd>{a.email ? <a href={`mailto:${a.email}`}>{a.email}</a> : <span class="belum">Belum diisi</span>}</dd></div>
          <div><dt>Jam layanan</dt><dd>{a.jam ? <Teks isi={a.jam} /> : <span class="belum">Belum diisi</span>}</dd></div>
        </dl>
        <div class="peta" data-peta={`https://www.google.com/maps?q=${cari}&output=embed`}>
          <p>Peta dimuat dari Google setelah tombol ditekan.</p>
          <button type="button" class="tombol" data-muat-peta>Tampilkan peta</button>
          <a href={`https://www.google.com/maps/search/?api=1&query=${cari}`} target="_blank" rel="noopener">Buka di Google Maps</a>
        </div>
      </div></section>
    </Halaman>,
  );
});

app.get('/robots.txt', (c) => c.text(`User-agent: *\nAllow: /\nSitemap: ${new URL(c.req.url).origin}/sitemap.xml\n`));
app.get('/sitemap.xml', async (c) => {
  const asal = new URL(c.req.url).origin;
  const { results } = await c.env.DB.prepare('SELECT slug FROM berita WHERE terbit = 1 ORDER BY tanggal DESC LIMIT 5000').all<{ slug: string }>();
  const url = ['', 'profil', 'guru', 'fasilitas', 'berita', 'prestasi', 'galeri', 'spmb', 'kontak', ...results.map((r) => `berita/${r.slug}`)];
  return c.body(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${url.map((u) => `<url><loc>${asal}/${u}</loc></url>`).join('')}</urlset>`, 200, { 'Content-Type': 'application/xml' });
});

app.notFound(async (c) => {
  const [a] = await ambil(c);
  return c.html(<Halaman atur={a} {...dasar(c)} judul="Halaman tidak ditemukan"><KepalaHalaman judul="Halaman tidak ditemukan"><p>Alamatnya mungkin salah ketik, atau beritanya sudah dihapus.</p><a class="tombol" href="/">Kembali ke beranda</a></KepalaHalaman></Halaman>, 404);
});
app.onError((e, c) => {
  console.error(e);
  return c.html('<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Gangguan</title><h1>Website sedang terganggu</h1><p>Coba muat ulang beberapa menit lagi.</p></html>', 500);
});
export default app;
