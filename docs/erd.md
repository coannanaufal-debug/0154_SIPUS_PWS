# ERD — SIPUS API (Perpustakaan Sekolah)

Entity Relationship Diagram (ERD) memodelkan entitas, atribut, dan hubungan antar data secara visual. Diagram ini memakai notasi **crow’s foot**: `1` berarti tepat satu, `N` berarti nol atau banyak.

## File diagram

| File | Kegunaan |
|---|---|
| [`docs/diagrams/erd.png`](diagrams/erd.png) | Gambar siap ditempel ke Google Docs |
| [`docs/diagrams/erd.svg`](diagrams/erd.svg) | Versi vektor |
| [`docs/diagrams/erd.drawio`](diagrams/erd.drawio) | File sumber yang bisa diedit di draw.io / diagrams.net |
| [`docs/diagrams/erd.mmd`](diagrams/erd.mmd) | Sumber Mermaid |

## Entitas

| Entitas | Peran |
|---|---|
| `USERS` | Akun sistem: admin, petugas, dan siswa |
| `AUTHORS` | Penulis buku |
| `CATEGORIES` | Kategori atau rak buku |
| `BOOKS` | Katalog buku dan stok |
| `LOANS` | Transaksi peminjaman dan pengembalian |
| `FINES` | Denda keterlambatan |
| `RESERVATIONS` | Antrean saat buku habis |
| `REVIEWS` | Ulasan dan rating buku |

Penanda pada tabel:

- **PK** = *Primary Key*, kunci utama tabel.
- **FK** = *Foreign Key*, kunci asing yang menghubungkan ke tabel lain.
- **UK** = *Unique Key*, nilai harus unik.

## Relasi dan foreign key

| Relasi | Kardinalitas | Foreign key | Penjelasan |
|---|---|---|---|
| `AUTHORS` → `BOOKS` | 1 : N | `books.author_id` | Satu penulis memiliki banyak buku |
| `CATEGORIES` → `BOOKS` | 1 : N | `books.category_id` | Satu kategori berisi banyak buku |
| `USERS` → `LOANS` | 1 : N | `loans.user_id` | Satu siswa bisa banyak meminjam |
| `USERS` → `LOANS` | 1 : N | `loans.officer_id` | Satu petugas bisa memproses banyak peminjaman |
| `BOOKS` → `LOANS` | 1 : N | `loans.book_id` | Satu buku bisa dipinjam berkali-kali |
| `USERS` → `FINES` | 1 : N | `fines.user_id` | Satu siswa bisa memiliki banyak denda |
| `LOANS` → `FINES` | 1 : 1 | `fines.loan_id` | Satu peminjaman maksimal satu denda |
| `USERS` → `RESERVATIONS` | 1 : N | `reservations.user_id` | Satu siswa bisa mengantre banyak buku |
| `BOOKS` → `RESERVATIONS` | 1 : N | `reservations.book_id` | Satu buku bisa memiliki banyak antrean |
| `USERS` → `REVIEWS` | 1 : N | `reviews.user_id` | Satu siswa bisa menulis banyak ulasan |
| `BOOKS` → `REVIEWS` | 1 : N | `reviews.book_id` | Satu buku bisa memiliki banyak ulasan |

Relasi banyak-ke-banyak antara siswa dan buku tidak digambar sebagai hubungan langsung. Relasi tersebut terselesaikan melalui tabel `LOANS`, `RESERVATIONS`, dan `REVIEWS` yang memegang foreign key ke kedua entitas.

## Aturan unik

- `users.email` — satu email hanya untuk satu akun.
- `users.nisn` — satu NISN hanya untuk satu siswa.
- `books.isbn` — satu ISBN hanya untuk satu buku.
- `categories.name` dan `categories.slug` — nama dan slug kategori tidak boleh sama.
- `fines.loan_id` — satu peminjaman hanya memiliki satu denda.
- `reviews (user_id, book_id)` — satu siswa hanya satu ulasan per buku.

## Alur data utama

1. **Peminjaman**: siswa memilih buku → sistem mengecek stok, batas 3 pinjaman aktif, dan denda belum lunas → data `LOANS` dibuat → `books.stock_available` berkurang.
2. **Pengembalian**: `loans.status` menjadi `returned` → stok bertambah → bila terlambat, `FINES` dibuat otomatis sebesar Rp1.000 per hari.
3. **Denda**: status berubah `unpaid` → `partial` → `paid` mengikuti pembayaran.
4. **Antrean**: saat stok habis, siswa masuk `RESERVATIONS`; petugas menandai `ready` saat buku kembali.
5. **Ulasan**: hanya siswa yang pernah meminjam buku tersebut yang boleh memberi rating 1–5.

> Gambar ERD di atas adalah versi revisi yang menampilkan PK/FK/UK dan hubungan antar tabel secara eksplisit. Silakan tempel `erd.png` ke Google Docs dan lampirkan link-nya saat pengumpulan.
