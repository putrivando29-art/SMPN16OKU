import { Hono, type Context } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { type Baris, type Env, KOLEKSI, type Kolom, PENGATURAN } from '../shared/skema.ts';
import { hariIni, headerAman, keAtur, kirimFoto, tanggalPanjang } from '../shared/umum.tsx';
import { hapusFoto, simpanFoto } from './foto.ts';
import { asalSama, acak, bolehCoba, buatSesi, hapusSesi, kunciSah, lupakanGagal, saltSah, samaAman, sesiAktif, sha256 } from './keamanan.ts';
import { Gerbang, Isian, Panel } from './tampilan.tsx';

type C = Context<{ Bindings: Env }>;
type Isi = Record<string, string | File | (string | File)[]>;
const app = new Hono<{ Bindings: Env }>();

app.use(headerAman([
  "default-src 'none'", "script-src 'self'", "style-src 'self'", "img-src 'self' blob:", "font-src 'self'", "connect-src 'self'",
  "form-action 'self'", "base-uri 'none'", "frame-ancestors 'none'",
].join('; ')));
app.use(async (c, next) => { await next(); if (!c.req.path.startsWith('/foto/')) c.res.headers.set('Cache-Control', 'no-store'); });
app.use(asalSama);
app.on('POST', ['/masuk', '/pasang'], bodyLimit({ maxSize: 16 * 1024 }));

const PESAN: Record<string, string> = { simpan: 'Perubahan tersimpan dan sudah tampil di website.', hapus: 'Data dihapus.', sandi: 'Kata sandi diganti. Perangkat lain sudah dikeluarkan.' };
const bingkai = (c: C) => ({ path: c.req.path, publik: c.env.PUBLIC_URL ?? '/', pesan: PESAN[c.req.query('ok') ?? ''] });
const akun = (c: C) => c.env.DB.prepare('SELECT email, salt, hash FROM admin WHERE id = 1').first<{ email: string; salt: string; hash: string }>();
const surel = (v: unknown) => String(v ?? '').trim().toLowerCase();

/* ---------- Pintu masuk ---------- */
const FormMasuk = ({ salt, galat }: { salt: string; galat?: string }) => (
  <Gerbang judul="Masuk admin" galat={galat}>
    <form method="post" action="/masuk" data-sandi="masuk" data-salt={salt}>
      <div class="isian"><label for="email">Email</label><input id="email" name="email" type="email" autocomplete="username" required /></div>
      <div class="isian"><label for="sandi">Kata sandi</label><input id="sandi" type="password" autocomplete="current-password" required data-asli /></div>
      <input type="hidden" name="kunci" />
      <button class="tombol">Masuk</button>
    </form>
  </Gerbang>
);
app.get('/masuk', async (c) => {
  const a = await akun(c);
  if (!a) return c.redirect('/pasang');
  if (await sesiAktif(c)) return c.redirect('/');
  return c.html(<FormMasuk salt={a.salt} />);
});
app.post('/masuk', async (c) => {
  const a = await akun(c);
  if (!a) return c.redirect('/pasang', 303);
  if (!(await bolehCoba(c))) return c.html(<FormMasuk salt={a.salt} galat="Terlalu banyak percobaan. Coba lagi 15 menit lagi." />, 429);
  const f = await c.req.parseBody();
  const cocok = await samaAman(`${surel(f.email)}|${kunciSah(f.kunci) ? await sha256(f.kunci) : ''}`, `${a.email}|${a.hash}`);
  if (!cocok) return c.html(<FormMasuk salt={a.salt} galat="Email atau kata sandi salah." />, 401);
  await lupakanGagal(c);
  await buatSesi(c);
  return c.redirect('/', 303);
});

const SandiBaru = () => (
  <>
    <div class="isian"><label for="baru">Kata sandi baru</label><p class="petunjuk" id="baru-p">Minimal 12 karakter. Gabungan beberapa kata lebih mudah diingat dan lebih kuat.</p><input id="baru" type="password" autocomplete="new-password" minlength={12} required aria-describedby="baru-p" data-baru /></div>
    <div class="isian"><label for="ulang">Ulangi kata sandi baru</label><input id="ulang" type="password" autocomplete="new-password" minlength={12} required data-ulang /></div>
    <input type="hidden" name="salt" /><input type="hidden" name="kunci_baru" />
  </>
);
const FormPasang = ({ galat }: { galat?: string }) => (
  <Gerbang judul="Buat akun admin" galat={galat}>
    <p>Halaman ini hanya bisa dipakai sekali, sebelum akun admin dibuat.</p>
    <form method="post" action="/pasang" data-sandi="pasang">
      <div class="isian"><label for="kode">Kode pemasangan</label><p class="petunjuk" id="kode-p">Nilai SETUP_TOKEN yang disimpan di pengaturan hosting.</p><input id="kode" name="kode" type="password" autocomplete="off" required aria-describedby="kode-p" /></div>
      <div class="isian"><label for="email">Email admin</label><input id="email" name="email" type="email" autocomplete="username" required maxlength={120} /></div>
      <SandiBaru />
      <button class="tombol">Buat akun</button>
    </form>
  </Gerbang>
);
app.get('/pasang', async (c) => ((await akun(c)) ? c.redirect('/masuk') : c.html(<FormPasang />)));
app.post('/pasang', async (c) => {
  if (await akun(c)) return c.redirect('/masuk', 303);
  if (!(await bolehCoba(c))) return c.html(<FormPasang galat="Terlalu banyak percobaan. Coba lagi 15 menit lagi." />, 429);
  const token = c.env.SETUP_TOKEN ?? '';
  if (token.length < 20) return c.html(<FormPasang galat="SETUP_TOKEN belum diatur di hosting, atau kurang dari 20 karakter." />, 503);
  const f = await c.req.parseBody();
  if (!(await samaAman(String(f.kode ?? ''), token))) return c.html(<FormPasang galat="Kode pemasangan salah." />, 401);
  if (!surel(f.email).includes('@') || !saltSah(f.salt) || !kunciSah(f.kunci_baru)) return c.html(<FormPasang galat="Data belum lengkap. Isi ulang formulir." />, 400);
  await c.env.DB.prepare('INSERT INTO admin (id, email, salt, hash) VALUES (1, ?, ?, ?) ON CONFLICT DO NOTHING').bind(surel(f.email), f.salt, await sha256(f.kunci_baru)).run();
  await lupakanGagal(c);
  return c.redirect('/masuk', 303);
});

/* ---------- Semua rute di bawah ini wajib masuk ---------- */
app.use(async (c, next) => ((await sesiAktif(c)) ? next() : c.redirect('/masuk', 303)));
app.use(bodyLimit({ maxSize: 24 * 1024 * 1024 }));
app.get('/foto/*', kirimFoto);
app.post('/keluar', async (c) => { await hapusSesi(c); return c.redirect('/masuk', 303); });

app.get('/', async (c) => {
  const nama = Object.keys(KOLEKSI);
  const hasil = await c.env.DB.batch<any>([
    c.env.DB.prepare('SELECT kunci, nilai FROM pengaturan'),
    ...nama.map((n) => c.env.DB.prepare(`SELECT COUNT(*) AS semua, COALESCE(SUM(terbit), 0) AS terbit FROM ${n}`)),
  ]);
  const a = keAtur(hasil[0].results);
  const kurang = Object.entries(PENGATURAN)
    .map(([k, v]) => ({ k, judul: v.judul, kosong: v.kolom.filter((x) => !a[x.nama]).map((x) => x.label) }))
    .filter((x) => x.kosong.length);
  return c.html(
    <Panel judul="Ringkasan" {...bingkai(c)}>
      <section>
        <h2>Isi website</h2>
        <table>
          <thead><tr><th>Bagian</th><th>Tampil</th><th>Disembunyikan</th><th><span class="sr">Tindakan</span></th></tr></thead>
          <tbody>{nama.map((n, i) => { const h = hasil[i + 1].results[0]; return <tr><td data-l="Bagian"><a href={`/data/${n}`}>{KOLEKSI[n].judul}</a></td><td data-l="Tampil">{h.terbit}</td><td data-l="Disembunyikan">{h.semua - h.terbit}</td><td><a class="tombol garis" href={`/data/${n}/baru`}>Tambah {KOLEKSI[n].satuan}</a></td></tr>; })}</tbody>
        </table>
      </section>
      <section>
        <h2>Yang belum diisi</h2>
        {kurang.length ? <ul class="kurang">{kurang.map((x) => <li><a href={`/atur/${x.k}`}>{x.judul}</a><span>{x.kosong.join(', ')}</span></li>)}</ul> : <p>Semua halaman sudah terisi.</p>}
      </section>
    </Panel>,
  );
});

/* ---------- Pembacaan formulir ---------- */
function periksa(kolom: Kolom[], f: Isi) {
  const nilai: Record<string, string> = {}, galat: Record<string, string> = {};
  for (const k of kolom) {
    if (k.tipe === 'foto') continue;
    const mentah = f[k.nama];
    const v = typeof mentah === 'string' ? mentah.replace(/\r\n/g, '\n').trim() : '';
    nilai[k.nama] = k.tipe === 'centang' ? (v ? '1' : '0') : v;
    if (k.wajib && !v) galat[k.nama] = `${k.label} wajib diisi.`;
    else if (k.maks && v.length > k.maks) galat[k.nama] = `${k.label} maksimal ${k.maks} karakter.`;
    else if (!v) { if (k.tipe === 'angka') nilai[k.nama] = '0'; continue; }
    else if (k.tipe === 'angka' && !/^\d{1,5}$/.test(v)) galat[k.nama] = `${k.label} harus berupa angka.`;
    else if (k.tipe === 'tanggal' && (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(v)))) galat[k.nama] = 'Tanggal tidak valid.';
    else if (k.tipe === 'pilih' && !k.pilihan!.some(([p]) => p === v)) galat[k.nama] = 'Pilihan tidak valid.';
    else if (k.tipe === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) galat[k.nama] = 'Alamat email tidak valid.';
    else if (k.tipe === 'tautan' && !/^https?:\/\/[^\s"'<>]+$/i.test(v)) galat[k.nama] = 'Tautan harus diawali https://';
  }
  return { nilai, galat };
}
/** Mengunggah foto baru dan mengembalikan nama foto lama yang boleh dihapus setelah data tersimpan. */
async function olahFoto(env: Env, kolom: Kolom[], f: Isi, lama: Record<string, unknown>, nilai: Record<string, string>, galat: Record<string, string>) {
  const buang: string[] = [], baru: string[] = [];
  for (const k of kolom.filter((x) => x.tipe === 'foto')) {
    const kini = String(lama[k.nama] ?? '');
    nilai[k.nama] = kini;
    const berkas = f[k.nama];
    if (berkas instanceof File && berkas.size > 0) {
      if (Object.keys(galat).length) { galat[k.nama] = 'Pilih ulang foto setelah memperbaiki isian lain.'; continue; }
      const h = await simpanFoto(env, berkas, f[`${k.nama}__kecil`]);
      if ('galat' in h) { galat[k.nama] = h.galat; continue; }
      nilai[k.nama] = h.nama; baru.push(h.nama);
      if (kini) buang.push(kini);
    } else if (f[`${k.nama}__hapus`] && !k.wajib) { nilai[k.nama] = ''; if (kini) buang.push(kini); }
    else if (k.wajib && !kini) galat[k.nama] = `${k.label} wajib diisi.`;
  }
  if (Object.keys(galat).length) { await Promise.all(baru.map((n) => hapusFoto(env, n))); for (const k of kolom) if (k.tipe === 'foto') nilai[k.nama] = String(lama[k.nama] ?? ''); }
  return buang;
}
const FormData_ = ({ kolom, nilai, galat, batal }: { kolom: Kolom[]; nilai: Record<string, unknown>; galat: Record<string, string>; batal: string }) => (
  <form method="post" enctype="multipart/form-data" class="formulir" data-formulir>
    {Object.keys(galat).length > 0 && <p class="galat" role="alert">Belum tersimpan. Periksa isian yang ditandai.</p>}
    {kolom.map((k) => <Isian k={k} nilai={String(nilai[k.nama] ?? '')} galat={galat[k.nama]} />)}
    <div class="aksi"><button class="tombol">Simpan</button><a class="tombol garis" href={batal}>Batal</a></div>
  </form>
);

/* ---------- Berita, guru, fasilitas, prestasi, galeri ---------- */
const koleksi = (c: C) => { const n = c.req.param('nama')!; return Object.hasOwn(KOLEKSI, n) ? { n, k: KOLEKSI[n] } : null; };
const satu = (c: C, n: string) => c.env.DB.prepare(`SELECT * FROM ${n} WHERE id = ?`).bind(Number(c.req.param('id'))).first<Baris>();
const PER_HAL = 30;

app.get('/data/:nama', async (c) => {
  const x = koleksi(c);
  if (!x) return c.notFound();
  const { n, k } = x, hal = Math.max(1, Number.parseInt(c.req.query('hal') ?? '1', 10) || 1);
  const { results } = await c.env.DB.prepare(`SELECT * FROM ${n} ORDER BY ${k.urut} LIMIT ? OFFSET ?`).bind(PER_HAL + 1, (hal - 1) * PER_HAL).all<Baris>();
  const labelInfo = k.kolom.find((q) => q.nama === k.info)!.label;
  return c.html(
    <Panel judul={k.judul} {...bingkai(c)}>
      <p><a class="tombol" href={`/data/${n}/baru`}>Tambah {k.satuan}</a></p>
      {results.length ? (
        <table>
          <thead><tr><th><span class="sr">Foto</span></th><th>{k.kolom.find((q) => q.nama === k.utama)!.label}</th><th>{labelInfo}</th><th>Status</th><th><span class="sr">Tindakan</span></th></tr></thead>
          <tbody>
            {results.slice(0, PER_HAL).map((b) => (
              <tr>
                <td class="kecil">{b.foto ? <img src={`/foto/s/${b.foto}`} alt="" loading="lazy" /> : <span>Tanpa foto</span>}</td>
                <td><a href={`/data/${n}/${b.id}`}>{b[k.utama]}</a></td>
                <td data-l={labelInfo}>{k.info === 'tanggal' ? tanggalPanjang(String(b.tanggal)) : String(b[k.info]).slice(0, 80)}</td>
                <td data-l="Status">{b.terbit ? 'Tampil' : 'Disembunyikan'}</td>
                <td><form method="post" action={`/data/${n}/${b.id}/hapus`} data-yakin={`Hapus "${b[k.utama]}"? Data dan fotonya tidak bisa dikembalikan.`}><button class="tombol bahaya" aria-label={`Hapus ${b[k.utama]}`}>Hapus</button></form></td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : <p class="kosong">Belum ada data. Tekan "Tambah {k.satuan}" untuk mengisi yang pertama.</p>}
      {(hal > 1 || results.length > PER_HAL) && <p class="aksi">{hal > 1 && <a class="tombol garis" href={`?hal=${hal - 1}`}>Sebelumnya</a>}{results.length > PER_HAL && <a class="tombol garis" href={`?hal=${hal + 1}`}>Berikutnya</a>}</p>}
    </Panel>,
  );
});

const slugkan = (t: string) => t.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70).replace(/-$/, '') || 'berita';

app.on(['GET', 'POST'], '/data/:nama/:id{baru|[0-9]+}', async (c) => {
  const x = koleksi(c);
  if (!x) return c.notFound();
  const { n, k } = x, baru = c.req.param('id') === 'baru';
  const lama = baru ? null : await satu(c, n);
  if (!baru && !lama) return c.notFound();
  const halaman = (nilai: Record<string, unknown>, galat: Record<string, string>, status: 200 | 400) =>
    c.html(<Panel judul={baru ? `Tambah ${k.satuan}` : `Ubah ${k.satuan}`} {...bingkai(c)}><FormData_ kolom={k.kolom} nilai={nilai} galat={galat} batal={`/data/${n}`} /></Panel>, status);
  if (c.req.method === 'GET') return halaman(lama ?? { tanggal: hariIni(), tahun: hariIni().slice(0, 4), urutan: 0, terbit: 1 }, {}, 200);

  const f = (await c.req.parseBody()) as Isi;
  const { nilai, galat } = periksa(k.kolom, f);
  const buang = await olahFoto(c.env, k.kolom, f, lama ?? {}, nilai, galat);
  if (Object.keys(galat).length) return halaman(nilai, galat, 400);
  const kunci = Object.keys(nilai), isi = Object.values(nilai);
  if (baru) {
    // Slug tidak berubah saat judul diedit supaya tautan yang sudah dibagikan tetap hidup.
    if (n === 'berita') { kunci.push('slug'); isi.push(`${slugkan(nilai.judul)}-${acak(3)}`); }
    await c.env.DB.prepare(`INSERT INTO ${n} (${kunci.join(', ')}) VALUES (${kunci.map(() => '?').join(', ')})`).bind(...isi).run();
  } else await c.env.DB.prepare(`UPDATE ${n} SET ${kunci.map((q) => `${q} = ?`).join(', ')} WHERE id = ?`).bind(...isi, lama!.id).run();
  await Promise.all(buang.map((q) => hapusFoto(c.env, q)));
  return c.redirect(`/data/${n}?ok=simpan`, 303);
});
app.post('/data/:nama/:id{[0-9]+}/hapus', async (c) => {
  const x = koleksi(c), b = x && (await satu(c, x.n));
  if (!x || !b) return c.notFound();
  await c.env.DB.prepare(`DELETE FROM ${x.n} WHERE id = ?`).bind(b.id).run();
  await hapusFoto(c.env, b.foto);
  return c.redirect(`/data/${x.n}?ok=hapus`, 303);
});

/* ---------- Isi halaman ---------- */
app.on(['GET', 'POST'], '/atur/:nama', async (c) => {
  const n = c.req.param('nama');
  if (!Object.hasOwn(PENGATURAN, n)) return c.notFound();
  const { judul, kolom } = PENGATURAN[n];
  const lama = keAtur((await c.env.DB.prepare('SELECT kunci, nilai FROM pengaturan').all<{ kunci: string; nilai: string }>()).results);
  const halaman = (nilai: Record<string, unknown>, galat: Record<string, string>, status: 200 | 400) =>
    c.html(<Panel judul={judul} {...bingkai(c)}><FormData_ kolom={kolom} nilai={nilai} galat={galat} batal="/" /></Panel>, status);
  if (c.req.method === 'GET') return halaman(lama, {}, 200);
  const f = (await c.req.parseBody()) as Isi;
  const { nilai, galat } = periksa(kolom, f);
  const buang = await olahFoto(c.env, kolom, f, lama, nilai, galat);
  if (Object.keys(galat).length) return halaman(nilai, galat, 400);
  await c.env.DB.batch(Object.entries(nilai).map(([k, v]) => c.env.DB.prepare('INSERT INTO pengaturan (kunci, nilai) VALUES (?1, ?2) ON CONFLICT (kunci) DO UPDATE SET nilai = ?2').bind(k, v)));
  await Promise.all(buang.map((q) => hapusFoto(c.env, q)));
  return c.redirect(`/atur/${n}?ok=simpan`, 303);
});

/* ---------- Akun ---------- */
app.on(['GET', 'POST'], '/akun', async (c) => {
  const a = (await akun(c))!;
  const halaman = (galat: string | undefined, status: 200 | 400 | 401 | 429) => c.html(
    <Panel judul="Akun" {...bingkai(c)}>
      <p>Masuk sebagai <b>{a.email}</b>.</p>
      <h2>Ganti kata sandi</h2>
      <p class="galat" role="alert" data-galat hidden={!galat}>{galat}</p>
      <form method="post" class="formulir" data-sandi="ganti" data-salt={a.salt}>
        <input type="text" value={a.email} autocomplete="username" hidden readonly />
        <div class="isian"><label for="lama">Kata sandi saat ini</label><input id="lama" type="password" autocomplete="current-password" required data-asli /></div>
        <input type="hidden" name="kunci" />
        <SandiBaru />
        <div class="aksi"><button class="tombol">Ganti kata sandi</button></div>
      </form>
    </Panel>, status);
  if (c.req.method === 'GET') return halaman(undefined, 200);
  if (!(await bolehCoba(c))) return halaman('Terlalu banyak percobaan. Coba lagi 15 menit lagi.', 429);
  const f = await c.req.parseBody();
  if (!kunciSah(f.kunci) || !(await samaAman(await sha256(f.kunci), a.hash))) return halaman('Kata sandi saat ini salah.', 401);
  if (!saltSah(f.salt) || !kunciSah(f.kunci_baru)) return halaman('Data belum lengkap. Isi ulang formulir.', 400);
  await c.env.DB.prepare('UPDATE admin SET salt = ?, hash = ? WHERE id = 1').bind(f.salt, await sha256(f.kunci_baru)).run();
  await lupakanGagal(c);
  await hapusSesi(c, true);
  await buatSesi(c);
  return c.redirect('/akun?ok=sandi', 303);
});

app.notFound((c) => c.html(<Gerbang judul="Halaman tidak ditemukan"><a class="tombol" href="/">Kembali ke ringkasan</a></Gerbang>, 404));
app.onError((e, c) => { console.error(e); return c.html(<Gerbang judul="Terjadi gangguan" galat="Perubahan mungkin belum tersimpan. Kembali, lalu coba lagi."><a class="tombol" href="/">Kembali ke ringkasan</a></Gerbang>, 500); });
export default app;
