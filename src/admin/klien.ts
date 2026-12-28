import { press } from 'motion';
import { animate } from 'motion/mini';

const $ = <T extends Element = HTMLElement>(s: string, akar: ParentNode = document) => akar.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, akar: ParentNode = document) => [...akar.querySelectorAll<T>(s)];
const hex = (b: ArrayBuffer | Uint8Array<ArrayBuffer>) => [...new Uint8Array(b as ArrayBuffer)].map((x) => x.toString(16).padStart(2, '0')).join('');

if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
  press('.tombol', (el) => { animate(el, { transform: 'scale(0.97)' }, { duration: 0.1 }); return () => { animate(el, { transform: 'scale(1)' }, { duration: 0.15 }); }; });

const menu = $<HTMLButtonElement>('.tombol-menu');
menu?.addEventListener('click', () => { const buka = menu.getAttribute('aria-expanded') !== 'true'; menu.setAttribute('aria-expanded', String(buka)); menu.textContent = buka ? 'Tutup' : 'Menu'; });

$$<HTMLFormElement>('[data-yakin]').forEach((f) => f.addEventListener('submit', (e) => { if (!confirm(f.dataset.yakin)) e.preventDefault(); }));

async function turunkan(sandi: string, salt: string) {
  const dasar = await crypto.subtle.importKey('raw', new TextEncoder().encode(sandi.normalize('NFKC')), 'PBKDF2', false, ['deriveBits']);
  const garam = Uint8Array.from(salt.match(/../g)!, (x) => Number.parseInt(x, 16));
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: garam, iterations: 600_000 }, dasar, 256));
}
$$<HTMLFormElement>('[data-sandi]').forEach((form) => form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const galat = $('[data-galat]')!, tombol = $<HTMLButtonElement>('button', form)!, tulisan = tombol.textContent;
  const isi = (n: string, v: string) => { $<HTMLInputElement>(`[name="${n}"]`, form)!.value = v; };
  const asli = $<HTMLInputElement>('[data-asli]', form), baru = $<HTMLInputElement>('[data-baru]', form);
  if (baru && baru.value !== $<HTMLInputElement>('[data-ulang]', form)!.value) { galat.textContent = 'Kedua kata sandi baru tidak sama.'; galat.hidden = false; return; }
  tombol.disabled = true; tombol.textContent = 'Memproses';
  try {
    if (asli) isi('kunci', await turunkan(asli.value, form.dataset.salt!));
    if (baru) { const salt = hex(crypto.getRandomValues(new Uint8Array(16))); isi('salt', salt); isi('kunci_baru', await turunkan(baru.value, salt)); }
    form.submit();
  } catch {
    galat.textContent = 'Browser ini tidak mendukung masuk yang aman. Pakai Chrome, Firefox, Safari, atau Edge terbaru.'; galat.hidden = false;
    tombol.disabled = false; tombol.textContent = tulisan;
  }
}));

/**
 * Foto dikecilkan di browser: unggahan ringan, dan data EXIF seperti lokasi GPS ikut hilang.
 * Mutu lalu ukuran diturunkan bertahap sampai hasilnya tidak lebih dari `maks` KB.
 */
async function kecilkan(gambar: ImageBitmap, sisi: number, maks: number) {
  for (; sisi > 200; sisi *= 0.8) {
    const s = Math.min(1, sisi / Math.max(gambar.width, gambar.height));
    const k = Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(gambar.width * s)), height: Math.max(1, Math.round(gambar.height * s)) });
    const x = k.getContext('2d')!;
    x.fillStyle = '#fff'; x.fillRect(0, 0, k.width, k.height); x.drawImage(gambar, 0, 0, k.width, k.height);
    const jadi = (t: string, mutu: number) => new Promise<Blob | null>((r) => k.toBlob(r, t, mutu));
    for (const mutu of [0.82, 0.72, 0.6]) {
      let b = await jadi('image/webp', mutu);
      if (b?.type !== 'image/webp') b = await jadi('image/jpeg', mutu);
      if (!b) throw new Error('gagal');
      if (b.size <= maks * 1024) return new File([b], 'foto', { type: b.type });
    }
  }
  throw new Error('gagal');
}
const ukuran = (n: number) => (n >= 1048576 ? `${(n / 1048576).toFixed(1).replace('.', ',')} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
const pasang = (input: HTMLInputElement, f: File) => { const d = new DataTransfer(); d.items.add(f); input.files = d.files; };
$$('[data-foto]').forEach((kotak) => {
  const [utama, mini] = $$<HTMLInputElement>('input[type=file]', kotak), status = $('[data-status]', kotak)!;
  utama.addEventListener('change', async () => {
    const f = utama.files?.[0];
    if (!f) return;
    const simpan = $<HTMLButtonElement>('button', utama.form!)!;
    simpan.disabled = true; status.textContent = 'Menyiapkan foto';
    try {
      const g = await createImageBitmap(f, { imageOrientation: 'from-image' });
      const besar = await kecilkan(g, 1600, 400);
      pasang(utama, besar); pasang(mini, await kecilkan(g, 640, 80)); g.close();
      const img = Object.assign(new Image(), { src: URL.createObjectURL(besar), alt: 'Pratinjau foto baru' });
      kotak.firstElementChild!.replaceWith(img);
      status.textContent = `Siap disimpan. Dikecilkan dari ${ukuran(f.size)} menjadi ${ukuran(besar.size)}.`;
    } catch { utama.value = ''; mini.value = ''; status.textContent = 'Berkas ini tidak bisa dibaca sebagai foto. Pilih JPG, PNG, atau WebP.'; }
    simpan.disabled = false;
  });
});

$$<HTMLFormElement>('[data-formulir]').forEach((f) => {
  let berubah = false;
  f.addEventListener('input', () => { berubah = true; });
  f.addEventListener('submit', () => { berubah = false; const b = $<HTMLButtonElement>('button', f)!; b.textContent = 'Menyimpan'; setTimeout(() => { b.disabled = true; }); });
  addEventListener('beforeunload', (e) => { if (berubah) e.preventDefault(); });
});
