// Ilustrasi kepala halaman. Satu ukuran bidang (400 x 240) dan satu garis lantai supaya semuanya sebanding.
import type { Child } from 'hono/jsx';

const T = '#3a6299', S = '#6e93c4', M = '#dce8f7', P = '#ffffff', O = '#f58a2c', E = '#ffc93c', E2 = '#e0a21b', G = '#0a1e3d';
const Bidang = ({ children }: { children?: Child }) => <svg class="gambar" viewBox="0 0 400 240" aria-hidden="true">{children}</svg>;
const K = (p: { x: number; y: number; w: number; h: number; f: string; r?: number }) => <rect x={p.x} y={p.y} width={p.w} height={p.h} fill={p.f} rx={p.r} />;
const baris = (n: number, mulai: number, langkah: number) => Array.from({ length: n }, (_, i) => mulai + i * langkah);
/** Punggung buku: [x, lebar, tinggi, warna], berdiri di garis y. */
const Buku = ({ y, isi }: { y: number; isi: [number, number, number, string][] }) => <>{isi.map(([x, w, h, f]) => <><K x={x} y={y - h} w={w} h={h} f={f} /><K x={x} y={y - h + 7} w={w} h={3} f={G} /></>)}</>;

const Gedung = () => (
  <Bidang>
    <path d="M22 128 36 104H364L378 128Z" fill={S} /><K x={32} y={128} w={336} h={112} f={M} />
    {[48, 82, 116, 262, 296, 330].map((x) => <><K x={x} y={148} w={22} h={46} f={T} /><K x={x} y={170} w={22} h={3} f={M} /></>)}
    <K x={32} y={212} w={336} h={28} f={S} />
    <K x={148} y={104} w={104} h={136} f={P} /><path d="M136 108 200 66 264 108V118H136Z" fill={O} /><circle cx="200" cy="96" r="8" fill={P} />
    <K x={158} y={134} w={8} h={98} f={S} /><K x={234} y={134} w={8} h={98} f={S} />
    <K x={178} y={156} w={44} h={76} f={T} /><K x={199} y={156} w={2} h={76} f={P} />
    <K x={148} y={232} w={104} h={8} f={S} />
    <K x={288} y={18} w={4} h={222} f={P} /><K x={292} y={20} w={48} h={15} f="#d92b2b" /><K x={292} y={35} w={48} h={15} f={P} />
  </Bidang>
);
const Kelas = () => (
  <Bidang>
    <K x={62} y={20} w={276} h={138} f={M} r={3} /><K x={71} y={29} w={258} h={120} f={T} />
    <path d="M92 112H172M92 112V52M92 112 164 60" stroke={P} stroke-width="3" fill="none" /><path d="M108 112a16 16 0 0 0-3-9" stroke={E} stroke-width="3" fill="none" />
    {[56, 74, 92].map((y, i) => <K x={204} y={y} w={[100, 84, 58][i]} h={4} f={S} />)}
    <K x={204} y={158} w={50} h={5} f={O} />
    <K x={42} y={188} w={316} h={12} f={P} /><K x={54} y={200} w={92} h={40} f={S} /><K x={254} y={200} w={92} h={40} f={S} /><K x={146} y={200} w={108} h={28} f={T} />
    <K x={74} y={176} w={74} h={12} f={O} /><K x={80} y={165} w={62} h={11} f={M} /><K x={76} y={155} w={64} h={10} f={E} />
    <circle cx="298" cy="154" r="21" fill={S} /><path d="M286 142c8-6 16-2 14 5s-10 4-9 12-9 2-9-6ZM306 158c6-2 9 0 10 3-2 6-6 9-10 10-3-4-3-10 0-13Z" fill={P} />
    <path d="M310 129a28 28 0 0 1-3 52" stroke={E} stroke-width="4" fill="none" /><K x={284} y={182} w={34} h={6} f={E} />
  </Bidang>
);
const Ruang = () => (
  <Bidang>
    <K x={34} y={22} w={142} h={218} f={M} />{[32, 100, 168].map((y) => <K x={43} y={y} w={124} h={y === 168 ? 62 : 59} f={T} />)}
    <Buku y={91} isi={[[48, 14, 46, P], [63, 11, 40, O], [75, 16, 49, S], [92, 12, 43, E], [105, 14, 47, P], [138, 15, 45, S], [154, 11, 39, O]]} />
    <Buku y={159} isi={[[48, 12, 41, E], [61, 16, 48, S], [94, 14, 44, P], [109, 12, 48, O], [122, 16, 42, S], [139, 12, 47, P]]} />
    <Buku y={230} isi={[[62, 16, 47, P], [79, 12, 42, S], [92, 14, 50, O], [121, 15, 45, S], [137, 12, 50, E], [150, 14, 43, P]]} />
    <K x={208} y={90} w={134} h={84} f={P} r={5} /><K x={216} y={98} w={118} h={62} f={T} />
    <K x={228} y={110} w={46} h={5} f={P} /><K x={228} y={122} w={70} h={4} f={S} /><K x={228} y={132} w={58} h={4} f={S} /><K x={228} y={143} w={26} h={8} f={O} />
    <K x={266} y={174} w={18} h={14} f={S} /><K x={246} y={186} w={58} h={6} f={P} />
    <K x={192} y={192} w={176} h={10} f={M} /><K x={204} y={202} w={9} h={38} f={S} /><K x={347} y={202} w={9} h={38} f={S} />
  </Bidang>
);
const Koran = () => (
  <Bidang>
    <path d="M118 34 316 22 332 226 134 240Z" fill={S} /><K x={92} y={26} w={204} h={214} f={P} />
    <K x={110} y={42} w={168} h={18} f="#12305c" /><K x={110} y={68} w={168} h={3} f={S} />
    <K x={110} y={82} w={92} h={66} f={T} /><path d="M110 148v-18l24-22 20 18 14-11 34 29v4Z" fill={S} /><circle cx="182" cy="100" r="8" fill={E} />
    <K x={214} y={82} w={64} h={9} f={O} />{baris(6, 99, 9).map((y, i) => <K x={214} y={y} w={i === 5 ? 40 : 64} h={4} f={S} />)}
    <K x={110} y={162} w={112} h={9} f="#12305c" />
    {[110, 168, 226].map((x, k) => baris(5, 182, 9).map((y, i) => <K x={x} y={y} w={i === 4 ? 28 + k * 6 : 52} h={4} f={S} />))}
  </Bidang>
);
/** Tinggi piala 176: cawan 88, tangkai 40, alas 48. Lebar cawan setengah tinggi keseluruhan. */
export const Piala = () => {
  const daun = [[96, 194, 28], [80, 172, 48], [71, 147, 68], [70, 121, 88], [77, 96, 108], [91, 74, 130]];
  const Ranting = () => <g fill={S}><path d="M122 214C78 198 54 142 92 62" fill="none" stroke={S} stroke-width="3" />{daun.map(([x, y, a]) => <><path transform={`translate(${x} ${y}) rotate(${a + 128})`} d="M0 0C8-10 22-10 32 0 22 8 8 8 0 0Z" /><path transform={`translate(${x} ${y}) rotate(${a + 208})`} d="M0 0C8-10 22-10 32 0 22 8 8 8 0 0Z" /></>)}</g>;
  return (
    <Bidang>
      <Ranting /><g transform="matrix(-1 0 0 1 400 0)"><Ranting /></g>
      <path d="M157 48H138c-6 0-9 4-8 10 3 26 18 43 43 47M243 48h19c6 0 9 4 8 10-3 26-18 43-43 47" fill="none" stroke={E2} stroke-width="7" />
      <path d="M154 34H246V62c0 36-16 62-46 62s-46-26-46-62Z" fill={E} /><path d="M200 34h46V62c0 36-16 62-46 62Z" fill={E2} />
      <K x={149} y={27} w={102} h={9} f={E} r={2} /><path d="M168 46v18c0 16 4 28 11 37" fill="none" stroke={P} stroke-width="5" stroke-linecap="round" opacity=".75" />
      <path d="M192 122h16l3 26 10 16h-42l10-16Z" fill={E2} /><K x={186} y={132} w={28} h={6} f={E} r={2} />
      <K x={172} y={164} w={56} h={9} f={E} /><path d="M166 173h68l6 34h-80Z" fill={P} /><K x={184} y={184} w={32} h={12} f={O} /><K x={150} y={207} w={100} h={12} f={M} />
      <K x={126} y={219} w={148} h={21} f={T} />
    </Bidang>
  );
};
const Peta = () => (
  <Bidang>
    <path d="M52 96 126 74V218L52 240Z" fill={M} /><path d="M126 74 200 96V240L126 218Z" fill={P} /><path d="M200 96 274 74V218L200 240Z" fill={M} /><path d="M274 74 348 96V240L274 218Z" fill={P} />
    <path d="M52 176 126 150 200 178 274 138 348 164V190L274 164 200 204 126 176 52 202Z" fill={S} />
    <path d="M92 84 104 225M232 86 246 226M310 85 298 225" stroke={T} stroke-width="4" fill="none" /><path d="M52 134 126 108 200 130 274 108 348 130" stroke={T} stroke-width="3" fill="none" stroke-dasharray="9 7" />
    <ellipse cx="200" cy="164" rx="20" ry="6" fill={G} opacity=".35" /><path d="M200 164C178 128 160 106 160 80a40 40 0 0 1 80 0c0 26-18 48-40 84Z" fill={O} /><circle cx="200" cy="80" r="16" fill={P} />
  </Bidang>
);
const Formulir = () => (
  <Bidang>
    <K x={112} y={26} w={166} h={214} f={S} r={6} /><K x={124} y={42} w={142} h={198} f={P} /><K x={164} y={16} w={62} h={24} f={E} r={4} /><K x={182} y={8} w={26} h={14} f={E} r={4} />
    <K x={138} y={58} w={74} h={9} f="#12305c" /><K x={138} y={74} w={52} h={4} f={S} /><K x={224} y={56} w={30} h={38} f={M} /><circle cx="239" cy="69" r="7" fill={S} /><path d="M227 94c0-20 24-20 24 0Z" fill={S} />
    {baris(4, 110, 30).map((y, i) => <><rect x="139" y={y} width="15" height="15" fill="none" stroke={T} stroke-width="3" />{i < 3 && <path d={`M142 ${y + 7} 146 ${y + 11} 154 ${y - 1}`} fill="none" stroke={O} stroke-width="4" />}<K x={166} y={y + 1} w={88} h={5} f={S} /><K x={166} y={y + 10} w={[64, 78, 52, 70][i]} h={4} f={M} /></>)}
    <g transform="translate(300 66) rotate(16)"><K x={0} y={0} w={18} h={18} f={M} /><K x={0} y={18} w={18} h={112} f={O} /><K x={12} y={18} w={6} h={112} f="#d9701a" /><path d="M0 130h18l-9 27Z" fill={M} /><path d="M6 148h6l-3 9Z" fill={G} /></g>
  </Bidang>
);
export const GAMBAR = { gedung: <Gedung />, kelas: <Kelas />, ruang: <Ruang />, koran: <Koran />, piala: <Piala />, peta: <Peta />, formulir: <Formulir /> };
