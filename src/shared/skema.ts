export type Env = { DB: D1Database; FOTO?: R2Bucket; PUBLIC_URL?: string; SETUP_TOKEN?: string };

export type Kolom = {
  nama: string;
  label: string;
  tipe: 'teks' | 'panjang' | 'tanggal' | 'angka' | 'pilih' | 'foto' | 'centang' | 'email' | 'tautan';
  wajib?: boolean;
  maks?: number;
  petunjuk?: string;
  pilihan?: [nilai: string, label: string][];
  baris?: number;
};
export type Baris = Record<string, string | number> & { id: number };
export type Koleksi = { judul: string; satuan: string; utama: string; info: string; urut: string; kolom: Kolom[] };

const terbit: Kolom = { nama: 'terbit', label: 'Tampilkan di website', tipe: 'centang' };
const urutan: Kolom = { nama: 'urutan', label: 'Urutan tampil', tipe: 'angka', petunjuk: 'Angka kecil tampil lebih dulu.' };
const FORMAT = 'Baris kosong memisahkan paragraf. Awali baris dengan "## " untuk subjudul, atau "- " untuk daftar.';

export const KOLEKSI: Record<string, Koleksi> = {
  berita: {
    judul: 'Berita & pengumuman', satuan: 'berita', utama: 'judul', info: 'tanggal', urut: 'tanggal DESC, id DESC',
    kolom: [
      { nama: 'judul', label: 'Judul', tipe: 'teks', wajib: true, maks: 160 },
      { nama: 'jenis', label: 'Jenis', tipe: 'pilih', wajib: true, pilihan: [['berita', 'Berita'], ['pengumuman', 'Pengumuman']] },
      { nama: 'tanggal', label: 'Tanggal', tipe: 'tanggal', wajib: true },
      { nama: 'ringkasan', label: 'Ringkasan', tipe: 'panjang', maks: 300, baris: 3, petunjuk: 'Satu atau dua kalimat untuk daftar berita.' },
      { nama: 'isi', label: 'Isi', tipe: 'panjang', wajib: true, maks: 30000, baris: 14, petunjuk: FORMAT },
      { nama: 'foto', label: 'Foto utama', tipe: 'foto' },
      terbit,
    ],
  },
  guru: {
    judul: 'Data guru', satuan: 'guru', utama: 'nama', info: 'jabatan', urut: 'urutan, nama',
    kolom: [
      { nama: 'nama', label: 'Nama dan gelar', tipe: 'teks', wajib: true, maks: 120 },
      { nama: 'jabatan', label: 'Jabatan', tipe: 'teks', maks: 100, petunjuk: 'Contoh isian: Guru, Wali kelas, Staf tata usaha.' },
      { nama: 'mapel', label: 'Mata pelajaran', tipe: 'teks', maks: 100 },
      { nama: 'mulai', label: 'Mengajar sejak tahun', tipe: 'angka', petunjuk: 'Contoh isian: 2010. Lama mengajar dihitung otomatis. Isi 0 kalau tidak ingin ditampilkan.' },
      { nama: 'pendidikan', label: 'Pendidikan terakhir', tipe: 'teks', maks: 120 },
      { nama: 'tentang', label: 'Deskripsi singkat', tipe: 'panjang', maks: 240, baris: 3, petunjuk: 'Satu atau dua kalimat umum. Jangan menulis tanggal lahir, alamat rumah, atau nomor pribadi.' },
      { nama: 'foto', label: 'Foto', tipe: 'foto' },
      urutan, terbit,
    ],
  },
  fasilitas: {
    judul: 'Fasilitas', satuan: 'fasilitas', utama: 'nama', info: 'keterangan', urut: 'urutan, nama',
    kolom: [
      { nama: 'nama', label: 'Nama fasilitas', tipe: 'teks', wajib: true, maks: 100 },
      { nama: 'keterangan', label: 'Keterangan', tipe: 'panjang', maks: 600, baris: 4 },
      { nama: 'foto', label: 'Foto', tipe: 'foto' },
      urutan, terbit,
    ],
  },
  prestasi: {
    judul: 'Prestasi', satuan: 'prestasi', utama: 'judul', info: 'tahun', urut: 'tahun DESC, id DESC',
    kolom: [
      { nama: 'judul', label: 'Nama prestasi', tipe: 'teks', wajib: true, maks: 160 },
      { nama: 'peraih', label: 'Peraih', tipe: 'teks', maks: 160, petunjuk: 'Minta izin orang tua sebelum menulis nama lengkap siswa.' },
      { nama: 'tingkat', label: 'Tingkat', tipe: 'pilih', pilihan: ['Sekolah', 'Kecamatan', 'Kabupaten', 'Provinsi', 'Nasional', 'Internasional'].map((t) => [t, t]) },
      { nama: 'tahun', label: 'Tahun', tipe: 'angka', wajib: true },
      { nama: 'keterangan', label: 'Keterangan', tipe: 'panjang', maks: 600, baris: 4 },
      { nama: 'foto', label: 'Foto', tipe: 'foto' },
      terbit,
    ],
  },
  galeri: {
    judul: 'Galeri kegiatan', satuan: 'foto', utama: 'judul', info: 'tanggal', urut: 'tanggal DESC, id DESC',
    kolom: [
      { nama: 'judul', label: 'Nama kegiatan', tipe: 'teks', wajib: true, maks: 120 },
      { nama: 'tanggal', label: 'Tanggal kegiatan', tipe: 'tanggal', wajib: true },
      { nama: 'foto', label: 'Foto', tipe: 'foto', wajib: true, petunjuk: 'Pastikan orang tua mengizinkan bila wajah siswa terlihat jelas.' },
      { nama: 'keterangan', label: 'Keterangan', tipe: 'panjang', maks: 300, baris: 3 },
      terbit,
    ],
  },
};

export const PENGATURAN: Record<string, { judul: string; kolom: Kolom[] }> = {
  profil: {
    judul: 'Profil sekolah',
    kolom: [
      { nama: 'nama', label: 'Nama sekolah', tipe: 'teks', wajib: true, maks: 100 },
      { nama: 'pengantar', label: 'Kalimat pengantar di beranda', tipe: 'panjang', maks: 220, baris: 3 },
      { nama: 'foto_beranda', label: 'Foto utama beranda', tipe: 'foto', petunjuk: 'Foto gedung atau gerbang sekolah.' },
      { nama: 'sejarah', label: 'Sejarah dan gambaran sekolah', tipe: 'panjang', maks: 10000, baris: 10, petunjuk: FORMAT },
      { nama: 'foto_profil', label: 'Foto halaman profil', tipe: 'foto' },
      { nama: 'npsn', label: 'NPSN', tipe: 'teks', maks: 12 },
      { nama: 'status_sekolah', label: 'Status', tipe: 'teks', maks: 30 },
      { nama: 'akreditasi', label: 'Akreditasi', tipe: 'teks', maks: 80, petunjuk: 'Isi sesuai sertifikat BAN yang masih berlaku.' },
      { nama: 'sk_pendirian', label: 'SK pendirian', tipe: 'teks', maks: 80 },
      { nama: 'kurikulum', label: 'Kurikulum', tipe: 'teks', maks: 80 },
    ],
  },
  'visi-misi': {
    judul: 'Visi & misi',
    kolom: [
      { nama: 'visi', label: 'Visi', tipe: 'panjang', maks: 600, baris: 4 },
      { nama: 'misi', label: 'Misi', tipe: 'panjang', maks: 4000, baris: 10, petunjuk: 'Tulis satu misi per baris.' },
    ],
  },
  sambutan: {
    judul: 'Sambutan kepala sekolah',
    kolom: [
      { nama: 'kepsek_nama', label: 'Nama kepala sekolah', tipe: 'teks', maks: 120 },
      { nama: 'kepsek_mulai', label: 'Menjabat sejak tahun', tipe: 'teks', maks: 4, petunjuk: 'Contoh isian: 2020. Lama menjabat dihitung otomatis.' },
      { nama: 'kepsek_tentang', label: 'Deskripsi singkat', tipe: 'panjang', maks: 240, baris: 3, petunjuk: 'Satu atau dua kalimat umum. Jangan menulis tanggal lahir, alamat rumah, atau nomor pribadi.' },
      { nama: 'kepsek_foto', label: 'Foto kepala sekolah', tipe: 'foto' },
      { nama: 'sambutan', label: 'Isi sambutan', tipe: 'panjang', maks: 6000, baris: 12, petunjuk: FORMAT },
    ],
  },
  spmb: {
    judul: 'Info SPMB (PPDB)',
    kolom: [
      { nama: 'spmb_status', label: 'Status pendaftaran', tipe: 'pilih', wajib: true, pilihan: [['belum', 'Belum diumumkan'], ['buka', 'Sedang dibuka'], ['tutup', 'Sudah ditutup']] },
      { nama: 'spmb_tahun', label: 'Tahun ajaran', tipe: 'teks', maks: 20 },
      { nama: 'spmb_jadwal', label: 'Jadwal', tipe: 'panjang', maks: 3000, baris: 6, petunjuk: FORMAT },
      { nama: 'spmb_syarat', label: 'Syarat dan berkas', tipe: 'panjang', maks: 5000, baris: 8, petunjuk: FORMAT },
      { nama: 'spmb_alur', label: 'Alur pendaftaran', tipe: 'panjang', maks: 5000, baris: 8, petunjuk: 'Tulis satu langkah per baris.' },
      { nama: 'spmb_tautan', label: 'Tautan pendaftaran resmi', tipe: 'tautan', maks: 300 },
    ],
  },
  kontak: {
    judul: 'Kontak & lokasi',
    kolom: [
      { nama: 'alamat', label: 'Alamat', tipe: 'panjang', wajib: true, maks: 300, baris: 3 },
      { nama: 'telepon', label: 'Telepon sekolah', tipe: 'teks', maks: 30 },
      { nama: 'email', label: 'Email sekolah', tipe: 'email', maks: 120 },
      { nama: 'jam', label: 'Jam layanan', tipe: 'panjang', maks: 300, baris: 3 },
      { nama: 'peta', label: 'Titik peta', tipe: 'teks', maks: 200, petunjuk: 'Koordinat dari Google Maps, misalnya hasil klik kanan lalu salin. Kosongkan untuk mencari berdasarkan alamat.' },
      { nama: 'instagram', label: 'Tautan Instagram', tipe: 'tautan', maks: 200 },
      { nama: 'facebook', label: 'Tautan Facebook', tipe: 'tautan', maks: 200 },
      { nama: 'youtube', label: 'Tautan YouTube', tipe: 'tautan', maks: 200 },
    ],
  },
};
