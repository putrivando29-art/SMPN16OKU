import type { Env } from '../shared/skema.ts';
import { acak } from './keamanan.ts';

const MAKS = 5 * 1024 * 1024;

/** Jenis berkas dibaca dari isinya, bukan dari nama atau tipe yang dikirim browser. */
function jenis(b: Uint8Array): [string, string] | null {
  const teks = (a: number, z: number) => String.fromCharCode(...b.subarray(a, z));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return ['jpg', 'image/jpeg'];
  if (b[0] === 0x89 && teks(1, 4) === 'PNG') return ['png', 'image/png'];
  if (teks(0, 4) === 'RIFF' && teks(8, 12) === 'WEBP') return ['webp', 'image/webp'];
  return null;
}

export async function simpanFoto(env: Env, besar: File, kecil: unknown): Promise<{ nama: string } | { galat: string }> {
  if (besar.size > MAKS) return { galat: 'Foto lebih besar dari 5 MB. Pilih foto yang lebih kecil.' };
  const isi = new Uint8Array(await besar.arrayBuffer());
  const j = jenis(isi);
  if (!j) return { galat: 'Berkas harus berupa foto JPG, PNG, atau WebP.' };
  let mini = isi;
  if (kecil instanceof File && kecil.size > 0 && kecil.size <= MAKS) {
    const k = new Uint8Array(await kecil.arrayBuffer());
    if (jenis(k)?.[0] === j[0]) mini = k;
  }
  const nama = `${acak(16)}.${j[0]}`;
  const opsi = { httpMetadata: { contentType: j[1] } };
  await Promise.all([env.FOTO.put(`l/${nama}`, isi, opsi), env.FOTO.put(`s/${nama}`, mini, opsi)]);
  return { nama };
}
export const hapusFoto = (env: Env, nama: unknown) => (nama ? env.FOTO.delete([`l/${nama}`, `s/${nama}`]) : Promise.resolve());
