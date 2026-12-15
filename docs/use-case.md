# Use Case Diagram - SIPUS API (Perpustakaan Sekolah)

Diagram use case untuk sistem perpustakaan sekolah dengan tiga aktor:
**Admin**, **Petugas Perpustakaan**, dan **Siswa**.

Salin blok Mermaid ke <https://mermaid.live> lalu ekspor PNG untuk Google Docs.

## Diagram

```mermaid
graph LR
    Admin((Admin))
    Petugas((Petugas))
    Siswa((Siswa))

    subgraph SIPUS["SIPUS - Sistem Perpustakaan Sekolah"]
        UC1["Daftar Akun"]
        UC2["Login / Logout"]
        UC3["Kelola Akun Pengguna"]
        UC4["Lihat Katalog Buku"]
        UC5["Cari & Filter Buku"]
        UC6["Kelola Buku, Penulis, Kategori"]
        UC7["Upload Cover Buku"]
        UC8["Pinjam Buku"]
        UC9["Kembalikan Buku"]
        UC10["Lihat Riwayat Peminjaman"]
        UC11["Lihat & Bayar Denda"]
        UC12["Kelola Denda"]
        UC13["Masuk Antrean Buku"]
        UC14["Kelola Antrean"]
        UC15["Tulis Ulasan & Rating"]
        UC16["Lihat Ringkasan Rating"]
    end

    Siswa --> UC1
    Siswa --> UC2
    Siswa --> UC4
    Siswa --> UC5
    Siswa --> UC8
    Siswa --> UC9
    Siswa --> UC10
    Siswa --> UC11
    Siswa --> UC13
    Siswa --> UC15
    Siswa --> UC16

    Petugas --> UC2
    Petugas --> UC4
    Petugas --> UC5
    Petugas --> UC6
    Petugas --> UC7
    Petugas --> UC8
    Petugas --> UC9
    Petugas --> UC10
    Petugas --> UC12
    Petugas --> UC14
    Petugas --> UC16

    Admin --> UC2
    Admin --> UC3
    Admin --> UC4
    Admin --> UC5
    Admin --> UC6
    Admin --> UC7
    Admin --> UC10
    Admin --> UC12
    Admin --> UC14
    Admin --> UC16
```

## Aktor & Hak Akses

| Aktor | Deskripsi | Hak Akses |
|---|---|---|
| **Admin** | Pengelola sistem | Semua fitur, termasuk mengelola akun pengguna |
| **Petugas** | Pustakawan sekolah | Kelola katalog, proses pinjam/kembali, kelola denda & antrean |
| **Siswa** | Anggota perpustakaan | Lihat katalog, pinjam, kembalikan, bayar denda, antrean, ulasan |

## Skenario Use Case Utama

### UC8 - Pinjam Buku
1. Siswa login dan memilih buku.
2. Sistem memeriksa: stok tersedia, pinjaman aktif < 3, tidak ada denda belum dibayar.
3. Sistem membuat data peminjaman dan mengurangi stok.
4. Sistem menampilkan tanggal jatuh tempo (7 hari).

### UC9 - Kembalikan Buku
1. Siswa atau petugas memilih peminjaman yang akan dikembalikan.
2. Sistem mencatat tanggal kembali dan menambah stok.
3. Jika melewati jatuh tempo, sistem membuat denda otomatis.

### UC13 - Masuk Antrean
1. Siswa membuka buku yang stoknya habis.
2. Sistem mencatat antrean dengan nomor urut.
3. Petugas menandai antrean siap saat buku dikembalikan (berlaku 2 hari).

### UC15 - Tulis Ulasan
1. Siswa membuka buku yang pernah dipinjam.
2. Sistem memeriksa riwayat peminjaman.
3. Siswa memberi rating 1-5 dan komentar.
4. Sistem menyimpan satu ulasan per siswa per buku.
