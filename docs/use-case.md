# Use Case — SIPUS API (Perpustakaan Sekolah)

Diagram use case memuat tiga aktor: **Siswa**, **Petugas Perpustakaan**, dan **Admin**. Versi revisi ini menambahkan relasi UML `<<include>>` dan `<<extend>>`.

## File diagram

| File | Kegunaan |
|---|---|
| [`docs/diagrams/use-case.png`](diagrams/use-case.png) | Gambar siap ditempel ke Google Docs |
| [`docs/diagrams/use-case.svg`](diagrams/use-case.svg) | Versi vektor |
| [`docs/diagrams/use-case.drawio`](diagrams/use-case.drawio) | File sumber yang bisa diedit di draw.io / diagrams.net |
| [`docs/diagrams/use-case.mmd`](diagrams/use-case.mmd) | Sumber teks lama |

## Makna relasi

| Relasi | Makna | Arah panah |
|---|---|---|
| `<<include>>` | Bagian yang **wajib** terjadi saat use case utama dijalankan | Dari use case utama → use case yang disertakan |
| `<<extend>>` | Bagian yang **opsional/bersyarat**, hanya terjadi bila kondisi tertentu terpenuhi | Dari use case tambahan → use case utama |

## Daftar `<<include>>`

| Use case utama | Use case yang di-include | Alasan |
|---|---|---|
| Pinjam Buku | Cek Stok & Aturan | Stok harus cukup, pinjaman aktif maksimal 3, dan tidak ada denda belum lunas |
| Tulis Ulasan & Rating | Cek Riwayat Peminjaman | Siswa hanya boleh mengulas buku yang pernah dipinjam |
| Kelola Buku/Penulis/Kategori | Login | Perubahan katalog hanya boleh dilakukan setelah autentikasi |

## Daftar `<<extend>>`

| Use case utama | Use case yang men-extend | Kondisi |
|---|---|---|
| Lihat Katalog Buku | Cari & Filter Buku | Pengguna ingin mencari judul/ISBN atau menyaring kategori |
| Pinjam Buku | Masuk Antrean | Stok buku habis |
| Kembalikan Buku | Buat Denda Otomatis | Pengembalian melewati tanggal jatuh tempo |

## Hak akses aktor

| Aktor | Deskripsi | Hak utama |
|---|---|---|
| **Siswa** | Anggota perpustakaan | Lihat katalog, pinjam, kembalikan, masuk antrean, bayar denda, menulis ulasan |
| **Petugas** | Pustakawan sekolah | Kelola katalog, memproses pinjam/kembali, kelola denda dan antrean |
| **Admin** | Pengelola sistem | Semua hak petugas + kelola akun pengguna |

## Skenario utama

### Pinjam Buku
1. Siswa login dan memilih buku dari katalog.
2. Sistem menjalankan **Cek Stok & Aturan** (`<<include>>`).
3. Jika stok habis, use case **Masuk Antrean** dijalankan (`<<extend>>`).
4. Sistem membuat data peminjaman, mengurangi stok, dan menampilkan jatuh tempo 7 hari.

### Kembalikan Buku
1. Siswa atau petugas memilih peminjaman aktif.
2. Sistem mencatat tanggal kembali dan menambah stok.
3. Jika terlambat, use case **Buat Denda Otomatis** dijalankan (`<<extend>>`).

### Tulis Ulasan & Rating
1. Siswa membuka detail buku.
2. Sistem menjalankan **Cek Riwayat Peminjaman** (`<<include>>`).
3. Siswa memberi rating 1–5 dan komentar; sistem menyimpan satu ulasan per siswa per buku.

> Gambar use case revisi menampilkan panah solid untuk hubungan aktor dan panah putus-putus untuk `<<include>>`/`<<extend>>`. Silakan tempel `use-case.png` ke Google Docs dan lampirkan link-nya saat pengumpulan.
