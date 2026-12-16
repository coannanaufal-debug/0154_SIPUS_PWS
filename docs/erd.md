# ERD — SIPUS API (Perpustakaan Sekolah)

ERD (Entity Relationship Diagram) memodelkan **konsep data** dan hubungan antar entitas secara visual. Diagram ini mengikuti notasi panduan Gliffy:

| Komponen | Bentuk | Arti |
|---|---|---|
| Entitas | Kotak | Kata benda/fokus data, misalnya `BUKU`, `SISWA` |
| Atribut | Oval | Sifat atau data yang dimiliki entitas |
| Relasi | Belah ketupat | Kata kerja yang menghubungkan dua entitas |
| Kardinalitas | Garis crow’s foot | Jumlah hubungan: `1`, `N`, atau `M` |

> **Catatan penting:** ERD tidak memuat `PK`, `FK`, atau `UK`. Penanda kunci dan foreign key adalah hasil pemetaan ke struktur tabel (RAT), bukan bagian dari ERD konseptual.

## File diagram

| File | Kegunaan |
|---|---|
| [`docs/diagrams/erd.png`](diagrams/erd.png) | Gambar siap ditempel ke Google Docs |
| [`docs/diagrams/erd.svg`](diagrams/erd.svg) | Versi vektor |
| [`docs/diagrams/erd.drawio`](diagrams/erd.drawio) | Sumber yang bisa diedit di draw.io / diagrams.net |
| [`docs/diagrams/erd.mmd`](diagrams/erd.mmd) | Sumber teks Mermaid |

## Entitas dan atribut

| Entitas | Atribut |
|---|---|
| `SISWA` | NISN, Nama, Email |
| `PETUGAS` | Nama, Email |
| `BUKU` | Judul, ISBN, Stok, Rak |
| `PENULIS` | Nama, Kewarganegaraan |
| `KATEGORI` | Nama, Slug |
| `PEMINJAMAN` | Tanggal Pinjam, Jatuh Tempo, Status |
| `DENDA` | Nominal, Status |
| `ANTREAN` | Nomor Antrean, Status |
| `ULASAN` | Rating, Komentar |

## Relasi dan kardinalitas

| Entitas 1 | Relasi | Entitas 2 | Kardinalitas |
|---|---|---|---|
| `PENULIS` | menulis | `BUKU` | 1 : N |
| `KATEGORI` | mengelompokkan | `BUKU` | 1 : N |
| `SISWA` | meminjam | `PEMINJAMAN` | 1 : N |
| `PETUGAS` | memproses | `PEMINJAMAN` | 1 : N |
| `BUKU` | dipinjam pada | `PEMINJAMAN` | 1 : N |
| `PEMINJAMAN` | menghasilkan | `DENDA` | 1 : 1 |
| `SISWA` | mengantre | `ANTREAN` | 1 : N |
| `BUKU` | diantre pada | `ANTREAN` | 1 : N |
| `SISWA` | menulis | `ULASAN` | 1 : N |
| `BUKU` | diulas pada | `ULASAN` | 1 : N |

Arti kardinalitas:

- **1 : N** — satu entitas pertama berhubungan dengan banyak entitas kedua.
- **1 : 1** — satu entitas pertama hanya berhubungan dengan satu entitas kedua.
- Hubungan banyak-ke-banyak antara siswa dan buku terselesaikan lewat entitas `PEMINJAMAN`, `ANTREAN`, dan `ULASAN`.

## Alur konseptual utama

1. **Penulis** menulis banyak **Buku**; setiap **Buku** masuk satu **Kategori**.
2. **Siswa** meminjam **Buku** melalui **Peminjaman** yang diproses oleh **Petugas**.
3. **Peminjaman** yang terlambat menghasilkan satu **Denda**.
4. Saat stok habis, **Siswa** masuk **Antrean** untuk buku tersebut.
5. **Siswa** menulis **Ulasan** pada buku yang pernah dipinjamnya.

> Gambar ERD di atas adalah versi revisi yang sudah mengikuti panduan Gliffy. Silakan tempel `erd.png` ke Google Docs dan lampirkan link-nya saat pengumpulan.
