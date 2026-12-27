CREATE TABLE pengaturan (kunci TEXT PRIMARY KEY, nilai TEXT NOT NULL DEFAULT '');

CREATE TABLE berita (
  id INTEGER PRIMARY KEY, slug TEXT NOT NULL UNIQUE, judul TEXT NOT NULL,
  jenis TEXT NOT NULL DEFAULT 'berita', ringkasan TEXT NOT NULL DEFAULT '', isi TEXT NOT NULL DEFAULT '',
  foto TEXT NOT NULL DEFAULT '', tanggal TEXT NOT NULL, terbit INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX berita_tanggal ON berita (terbit, tanggal DESC);

CREATE TABLE guru (
  id INTEGER PRIMARY KEY, nama TEXT NOT NULL, jabatan TEXT NOT NULL DEFAULT '', mapel TEXT NOT NULL DEFAULT '',
  mulai INTEGER NOT NULL DEFAULT 0, pendidikan TEXT NOT NULL DEFAULT '', tentang TEXT NOT NULL DEFAULT '',
  foto TEXT NOT NULL DEFAULT '', urutan INTEGER NOT NULL DEFAULT 0, terbit INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE fasilitas (
  id INTEGER PRIMARY KEY, nama TEXT NOT NULL, keterangan TEXT NOT NULL DEFAULT '',
  foto TEXT NOT NULL DEFAULT '', urutan INTEGER NOT NULL DEFAULT 0, terbit INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE prestasi (
  id INTEGER PRIMARY KEY, judul TEXT NOT NULL, peraih TEXT NOT NULL DEFAULT '', tingkat TEXT NOT NULL DEFAULT '',
  tahun INTEGER NOT NULL, keterangan TEXT NOT NULL DEFAULT '', foto TEXT NOT NULL DEFAULT '', terbit INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE galeri (
  id INTEGER PRIMARY KEY, judul TEXT NOT NULL, keterangan TEXT NOT NULL DEFAULT '',
  foto TEXT NOT NULL DEFAULT '', tanggal TEXT NOT NULL, terbit INTEGER NOT NULL DEFAULT 0
);

-- CHECK (id = 1) menjamin hanya ada satu akun admin.
CREATE TABLE admin (id INTEGER PRIMARY KEY CHECK (id = 1), email TEXT NOT NULL, salt TEXT NOT NULL, hash TEXT NOT NULL);
CREATE TABLE sesi (hash TEXT PRIMARY KEY, kedaluwarsa INTEGER NOT NULL);
CREATE TABLE percobaan (ip TEXT NOT NULL, waktu INTEGER NOT NULL);
CREATE INDEX percobaan_ip ON percobaan (ip, waktu);

-- Sumber: referensi.data.kemdikbud.go.id/tabs.php?npsn=10604675. Cocokkan dengan dokumen sekolah.
INSERT INTO pengaturan (kunci, nilai) VALUES
  ('nama', 'SMP Negeri 16 OKU'),
  ('npsn', '10604675'),
  ('status_sekolah', 'Negeri'),
  ('sk_pendirian', '0283/O/1991, 30 Mei 1991'),
  ('alamat', 'Jln. Raya Baturaja Muaradua, Desa Tanjung Lengkayap, Kecamatan Lengkiti, Kabupaten Ogan Komering Ulu, Sumatera Selatan'),
  ('spmb_status', 'belum');
