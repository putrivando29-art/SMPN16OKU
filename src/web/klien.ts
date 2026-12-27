import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { animate } from 'motion/mini';
import { hover, press } from 'motion';

gsap.registerPlugin(ScrollTrigger);
const $ = <T extends Element = HTMLElement>(s: string, akar: ParentNode = document) => akar.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, akar: ParentNode = document) => [...akar.querySelectorAll<T>(s)];
const tenang = matchMedia('(prefers-reduced-motion: reduce)');

// Menu ponsel
const tombolMenu = $<HTMLButtonElement>('.tombol-menu')!;
const aturMenu = (buka: boolean) => { tombolMenu.setAttribute('aria-expanded', String(buka)); tombolMenu.textContent = buka ? 'Tutup' : 'Menu'; };
tombolMenu.addEventListener('click', () => aturMenu(tombolMenu.getAttribute('aria-expanded') !== 'true'));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && tombolMenu.getAttribute('aria-expanded') === 'true') { aturMenu(false); tombolMenu.focus(); } });

// Toast
const toast = $('.toast')!;
let waktuToast = 0;
function beriTahu(pesan: string) {
  toast.textContent = pesan;
  toast.classList.add('tampil');
  clearTimeout(waktuToast);
  waktuToast = window.setTimeout(() => toast.classList.remove('tampil'), 2600);
}
$$<HTMLButtonElement>('[data-salin]').forEach((t) => t.addEventListener('click', () =>
  navigator.clipboard.writeText(t.dataset.salin!).then(() => beriTahu('Alamat disalin'), () => beriTahu('Gagal menyalin. Pilih teks alamat secara manual.'))));

// Peta hanya dimuat saat diminta agar halaman tetap ringan
$('[data-muat-peta]')?.addEventListener('click', () => {
  const kotak = $('[data-peta]')!;
  const f = Object.assign(document.createElement('iframe'), { src: kotak.dataset.peta!, title: 'Peta lokasi sekolah', referrerPolicy: 'no-referrer-when-downgrade' });
  kotak.replaceChildren(f);
});

// Kerangka berkilau selama foto diunduh
function pantauFoto(akar: ParentNode) {
  $$<HTMLImageElement>('.foto img', akar).forEach((img) => {
    if (img.complete) return;
    const kotak = img.parentElement!;
    kotak.classList.add('memuat');
    const selesai = () => kotak.classList.remove('memuat');
    img.addEventListener('load', selesai, { once: true });
    img.addEventListener('error', selesai, { once: true });
  });
}
pantauFoto(document);

// Galeri layar penuh
const lihat = $<HTMLDialogElement>('dialog.lihat');
if (lihat) {
  const daftar = $$<HTMLAnchorElement>('[data-galeri]');
  let kini = 0;
  const buka = (i: number) => {
    kini = (i + daftar.length) % daftar.length;
    const a = daftar[kini], img = $<HTMLImageElement>('img', lihat)!;
    img.src = a.href; img.alt = a.dataset.judul!;
    $('p', lihat)!.textContent = `${a.dataset.judul}. ${a.dataset.ket}`;
    if (!lihat.open) lihat.showModal();
  };
  daftar.forEach((a, i) => a.addEventListener('click', (e) => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); buka(i); }));
  $$('[data-geser]', lihat).forEach((t) => t.addEventListener('click', () => buka(kini + Number(t.dataset.geser))));
  $('[data-tutup]', lihat)!.addEventListener('click', () => lihat.close());
  lihat.addEventListener('click', (e) => { if (e.target === lihat) lihat.close(); });
  lihat.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') buka(kini - 1); if (e.key === 'ArrowRight') buka(kini + 1); });
}

/**
 * Interaksi pada kartu dan tombol memakai Motion. GSAP di bawah hanya menggerakkan pembungkusnya (section, li),
 * sehingga dua pustaka tidak pernah menulis transform ke elemen yang sama.
 */
function interaksi(akar: ParentNode): () => void {
  const lepas: (() => void)[] = [];
  const kartu = $$('.kartu, .galeri a', akar), tombol = $$('.tombol:not([data-magnet])', akar);
  if (tenang.matches) return () => {};
  if (kartu.length) lepas.push(hover(kartu, (el) => {
    const img = $('.foto img', el);
    animate(el, { transform: 'translateY(-6px)' }, { duration: 0.25 });
    if (img) animate(img, { transform: 'scale(1.04)' }, { duration: 0.5 });
    return () => { animate(el, { transform: 'translateY(0px)' }, { duration: 0.25 }); if (img) animate(img, { transform: 'scale(1)' }, { duration: 0.4 }); };
  }));
  if (tombol.length) lepas.push(press(tombol, (el) => {
    animate(el, { transform: 'scale(0.96)' }, { duration: 0.1 });
    return () => { animate(el, { transform: 'scale(1)' }, { duration: 0.2 }); };
  }));
  return () => lepas.forEach((f) => f());
}

// Pencarian berita tanpa memuat ulang halaman
let lepasHasil = () => {};
const cari = $<HTMLFormElement>('form.cari'), hasil = $('#hasil');
if (cari && hasil) {
  let batal: AbortController | undefined, tunda = 0;
  const jalankan = async () => {
    batal?.abort(); batal = new AbortController();
    const p = new URLSearchParams([...new FormData(cari)].filter(([, v]) => v) as [string, string][]);
    const alamat = `/berita${p.size ? `?${p}` : ''}`;
    hasil.setAttribute('aria-busy', 'true');
    hasil.innerHTML = `<ul class="kisi" aria-hidden="true">${'<li class="rangka"><i></i><b></b><b></b></li>'.repeat(3)}</ul>`;
    try {
      p.set('potongan', '1');
      const r = await fetch(`/berita?${p}`, { signal: batal.signal });
      if (!r.ok) throw new Error(String(r.status));
      lepasHasil();
      hasil.innerHTML = await r.text();
      pantauFoto(hasil);
      lepasHasil = interaksi(hasil);
      history.replaceState(null, '', alamat);
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
      hasil.innerHTML = '<p class="belum">Pencarian gagal. Periksa koneksi internet, lalu tekan Cari lagi.</p>';
    }
    hasil.removeAttribute('aria-busy');
  };
  cari.addEventListener('submit', (e) => { e.preventDefault(); clearTimeout(tunda); jalankan(); });
  cari.addEventListener('input', () => { clearTimeout(tunda); tunda = window.setTimeout(jalankan, 350); });
}

/** Foto galeri bergantian tiap 4 detik. Berhenti saat dijeda, disorot, atau tab tidak dilihat. */
function putar(): () => void {
  const kotak = $('[data-putar]'), foto = kotak ? $$<HTMLImageElement>('img', kotak) : [];
  const tombol = kotak && $<HTMLButtonElement>('.jeda', kotak);
  if (!kotak || !tombol || foto.length < 2) return () => {};
  let kini = 0, jeda = tenang.matches, disorot = false;
  const batal = new AbortController(), o = { signal: batal.signal };
  const label = () => { tombol.textContent = jeda ? 'Putar' : 'Jeda'; };
  tombol.hidden = false; label();
  foto.forEach((f) => { f.loading = 'eager'; });
  tombol.addEventListener('click', () => { jeda = !jeda; label(); }, o);
  kotak.addEventListener('pointerenter', (e) => { disorot = e.pointerType === 'mouse'; }, o);
  kotak.addEventListener('pointerleave', () => { disorot = false; }, o);
  const waktu = setInterval(() => {
    const berikut = (kini + 1) % foto.length;
    if (jeda || disorot || document.hidden || !foto[berikut].complete) return;
    foto[kini].classList.remove('kini'); foto[kini].setAttribute('aria-hidden', 'true');
    kini = berikut;
    foto[kini].classList.add('kini'); foto[kini].removeAttribute('aria-hidden');
  }, 4000);
  return () => { clearInterval(waktu); batal.abort(); };
}

function gerak(): () => void {
  const lepas = interaksi(document), lepasPutar = putar();
  const mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    // Elemen yang sudah terlihat saat halaman dibuka dilewati supaya tidak berkedip.
    const bawah = (el: Element) => el.getBoundingClientRect().top > innerHeight * 0.92;
    $$('[data-muncul]').filter(bawah).forEach((el) =>
      gsap.from(el.classList.contains('atap') ? el.children : el, { y: 36, opacity: 0, duration: 0.7, ease: 'power2.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: el, start: 'top 86%', once: true } }));
    $$('[data-bertahap]').filter(bawah).forEach((ul) =>
      gsap.from(ul.children, { y: 22, opacity: 0, duration: 0.5, stagger: 0.07, ease: 'power2.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: ul, start: 'top 88%', once: true } }));
    // Gerak khas 1: lambang sekolah hidup sekali saat beranda dibuka. Buku terbuka, sayap mengembang, api menyala.
    if ($('.hero .lambang')) {
      gsap.timeline({ defaults: { ease: 'back.out(1.5)' } })
        .from('.hero .lambang', { scale: 0.7, opacity: 0, duration: 0.5, transformOrigin: '50% 60%' })
        .from('.l-buku', { scaleX: 0, svgOrigin: '500 650', duration: 0.5 }, '-=0.15')
        .from('.l-angka', { opacity: 0, duration: 0.25, ease: 'none' }, '-=0.2')
        .from('.l-sayap', { scale: 0.15, rotation: 38, svgOrigin: '512 500', duration: 0.8 }, '-=0.15')
        .from('.l-api', { scale: 0, svgOrigin: '500 388', duration: 0.55 }, '-=0.35');
    }
    if ($('.piala-gambar')) gsap.timeline({ defaults: { ease: 'back.out(1.6)' } })
      .from('.piala-gambar', { y: 40, opacity: 0, duration: 0.6 })
      .from('.p-telinga', { scaleX: 0.5, svgOrigin: '100 70', duration: 0.45 }, '-=0.25')
      .from('.p-api', { scale: 0, svgOrigin: '100 106', duration: 0.5, stagger: 0.12 }, '-=0.2');
    // Garis atap digambar dari kiri ke kanan, sekali.
    const garis = $$<SVGPathElement>('.garis-atap path');
    if (garis.length) gsap.fromTo(garis, { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.1, stagger: 0.12, ease: 'power2.inOut', clearProps: 'strokeDasharray,strokeDashoffset' });
    // Gerak khas 2: atap segi lima naik mengikuti gulir.
    $$('.atap').forEach((el) => gsap.fromTo(el, { '--puncak': '0rem' }, { '--puncak': '2.6rem', ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'top 55%', scrub: true } }));
    const p = $('[data-paralaks]');
    if (p) gsap.to(p, { yPercent: 7, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  });
  // Efek yang bergantung pada tetikus tidak dipasang di layar sentuh.
  mm.add('(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)', () => {
    const batal = new AbortController(), o = { signal: batal.signal };
    $$('[data-magnet]').forEach((el) => {
      const x = gsap.quickTo(el, 'x', { duration: 0.3 }), y = gsap.quickTo(el, 'y', { duration: 0.3 });
      el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); x((e.clientX - r.left - r.width / 2) * 0.18); y((e.clientY - r.top - r.height / 2) * 0.25); }, o);
      el.addEventListener('pointerleave', () => { x(0); y(0); }, o);
    });
    $$('[data-miring] > .foto').forEach((el) => {
      gsap.set(el, { transformPerspective: 800 });
      const rx = gsap.quickTo(el, 'rotationX', { duration: 0.4 }), ry = gsap.quickTo(el, 'rotationY', { duration: 0.4 });
      el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); ry(((e.clientX - r.left) / r.width - 0.5) * 9); rx((0.5 - (e.clientY - r.top) / r.height) * 9); }, o);
      el.addEventListener('pointerleave', () => { rx(0); ry(0); }, o);
    });
    // Titik menempel tepat di posisi tetikus, tanpa penghalusan, supaya tidak terasa tertinggal.
    const kursor = Object.assign(document.createElement('div'), { className: 'kursor' }), akar = document.documentElement;
    kursor.setAttribute('aria-hidden', 'true');
    document.body.append(kursor);
    const sembunyi = () => { kursor.classList.remove('jalan'); akar.classList.remove('bertitik'); };
    addEventListener('pointermove', (e) => {
      const t = e.target as Element;
      if (e.pointerType !== 'mouse' || t.closest?.('input, select, textarea, iframe, dialog')) return sembunyi();
      kursor.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
      kursor.classList.add('jalan'); akar.classList.add('bertitik');
      kursor.classList.toggle('aktif', !!t.closest?.('a, button'));
    }, o);
    document.addEventListener('pointerleave', sembunyi, o);
    return () => { batal.abort(); sembunyi(); kursor.remove(); };
  });
  return () => { mm.revert(); lepas(); lepasPutar(); lepasHasil(); };
}
let bersihkan = gerak();
addEventListener('pagehide', () => bersihkan());
addEventListener('pageshow', (e) => { if (e.persisted) bersihkan = gerak(); });
