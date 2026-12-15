# ERD - SIPUS API (Perpustakaan Sekolah)

Diagram Entity Relationship untuk sistem perpustakaan sekolah.
Salin blok Mermaid di bawah ke <https://mermaid.live> lalu ekspor PNG/SVG
untuk ditempel ke Google Docs.

## Diagram

```mermaid
erDiagram
    USERS ||--o{ LOANS : "meminjam (user_id)"
    USERS ||--o{ LOANS : "memproses (officer_id)"
    USERS ||--o{ FINES : "menanggung"
    USERS ||--o{ REVIEWS : "menulis"
    USERS ||--o{ RESERVATIONS : "mengantre"

    AUTHORS ||--o{ BOOKS : "menulis"
    CATEGORIES ||--o{ BOOKS : "mengelompokkan"

    BOOKS ||--o{ LOANS : "dipinjam"
    BOOKS ||--o{ REVIEWS : "diulas"
    BOOKS ||--o{ RESERVATIONS : "diantre"

    LOANS ||--o| FINES : "menghasilkan"

    USERS {
        int id PK
        varchar name
        varchar email UK
        varchar password
        enum role "admin | petugas | siswa"
        varchar nisn UK
        varchar phone
        boolean is_active
        text refresh_token
        timestamp last_login_at
        timestamp created_at
        timestamp updated_at
    }

    AUTHORS {
        int id PK
        varchar name
        varchar nationality
        int birth_year
        text bio
        timestamp created_at
        timestamp updated_at
    }

    CATEGORIES {
        int id PK
        varchar name UK
        varchar slug UK
        text description
        timestamp created_at
        timestamp updated_at
    }

    BOOKS {
        int id PK
        varchar title
        varchar isbn UK
        int author_id FK
        int category_id FK
        varchar publisher
        int publish_year
        varchar shelf_code
        text synopsis
        int stock_total
        int stock_available
        varchar cover_path
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }

    LOANS {
        int id PK
        int user_id FK "peminjam"
        int book_id FK
        int officer_id FK "petugas"
        date loan_date
        date due_date
        date return_date
        enum status "borrowed | returned | overdue | lost"
        text notes
        timestamp created_at
        timestamp updated_at
    }

    FINES {
        int id PK
        int loan_id FK,UK
        int user_id FK
        int days_late
        int amount
        int paid_amount
        enum status "unpaid | partial | paid"
        timestamp paid_at
        timestamp created_at
        timestamp updated_at
    }

    REVIEWS {
        int id PK
        int user_id FK
        int book_id FK
        int rating "1-5"
        text comment
        timestamp created_at
        timestamp updated_at
    }

    RESERVATIONS {
        int id PK
        int user_id FK
        int book_id FK
        int queue_number
        enum status "waiting | ready | fulfilled | cancelled"
        timestamp reserved_at
        timestamp expires_at
        timestamp created_at
        timestamp updated_at
    }
```

## Keterangan Relasi

| Relasi | Kardinalitas | Penjelasan |
|---|---|---|
| users -> loans (user_id) | 1 : N | Satu siswa bisa punya banyak peminjaman |
| users -> loans (officer_id) | 1 : N | Satu petugas bisa memproses banyak peminjaman |
| authors -> books | 1 : N | Satu penulis bisa menulis banyak buku |
| categories -> books | 1 : N | Satu kategori berisi banyak buku |
| books -> loans | 1 : N | Satu buku bisa dipinjam berkali-kali |
| loans -> fines | 1 : 1 | Satu peminjaman maksimal menghasilkan satu denda |
| users -> fines | 1 : N | Satu siswa bisa punya banyak denda |
| users -> reviews | 1 : N | Satu siswa bisa menulis banyak ulasan |
| books -> reviews | 1 : N | Satu buku bisa punya banyak ulasan |
| users -> reservations | 1 : N | Satu siswa bisa mengantre banyak buku |
| books -> reservations | 1 : N | Satu buku bisa punya banyak antrean |

## Aturan Unik (Unique Constraint)

- `users.email` — satu email hanya untuk satu akun
- `users.nisn` — satu NISN hanya untuk satu siswa
- `books.isbn` — satu ISBN hanya untuk satu judul buku
- `categories.name` dan `categories.slug` — nama kategori tidak boleh sama
- `fines.loan_id` — satu peminjaman hanya punya satu denda
- `reviews (user_id, book_id)` — satu siswa satu ulasan per buku

## Alur Bisnis Utama

1. **Peminjaman**: siswa memilih buku → cek stok → stok berkurang → `loans` dibuat dengan `due_date` = tanggal pinjam + 7 hari.
2. **Pengembalian**: `loans.status` menjadi `returned` → stok bertambah → jika melewati `due_date`, `fines` dibuat otomatis (Rp1.000 × jumlah hari terlambat).
3. **Denda**: `fines.status` berubah `unpaid` → `partial` → `paid` sesuai jumlah pembayaran.
4. **Antrean**: saat `stock_available` = 0, siswa masuk `reservations` dengan nomor urut; petugas menandai `ready` saat buku kembali.
5. **Ulasan**: hanya siswa yang pernah meminjam buku tersebut yang boleh memberi rating.
