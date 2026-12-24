# SIPUS API — Web Service Perpustakaan Sekolah

REST API untuk sistem perpustakaan sekolah. Dibuat untuk **Final Project mata kuliah Pengembangan Web Service**.

Aplikasi ini mengelola katalog buku, peminjaman, pengembalian, denda keterlambatan, antrean buku, dan ulasan buku — lengkap dengan autentikasi JWT, hak akses berbasis role, dokumentasi Swagger, dan sudah berjalan online di Vercel dengan database Supabase. Tersedia juga **SIPUS Bot**, asisten tanya jawab yang menjawab memakai data perpustakaan asli melalui SnifoxAI.

- **API online:** https://sipus-api.vercel.app
- **Dokumentasi API:** https://sipus-api.vercel.app/api-docs
- **Repository:** https://github.com/coannanaufal-debug/0154_SIPUS_PWS

---

## Daftar Isi

- [Fitur](#fitur)
- [Teknologi](#teknologi)
- [Struktur Folder](#struktur-folder)
- [Cara Menjalankan](#cara-menjalankan)
- [Akun Demo](#akun-demo)
- [Hak Akses Tiap Role](#hak-akses-tiap-role)
- [Daftar Endpoint](#daftar-endpoint)
- [Contoh Penggunaan](#contoh-penggunaan)
- [Aturan Bisnis](#aturan-bisnis)
- [Dokumentasi & Diagram](#dokumentasi--diagram)
- [Deployment](#deployment)
- [Progress Pengerjaan](#progress-pengerjaan)

---

## Fitur

### Autentikasi & Otorisasi
- Register akun siswa
- Login dengan JWT **access token** (15 menit) + **refresh token** (7 hari)
- Refresh token rotation — token lama otomatis tidak berlaku
- Logout menghapus refresh token dari database
- Hak akses berbasis role: `admin`, `petugas`, `siswa`

### Katalog Buku
- Data awal (seeder) berisi **20 judul buku contoh** dari 5 penulis dan 5 kategori
- CRUD buku lengkap dengan pencarian judul/ISBN, filter kategori & penulis, pagination, dan pengurutan
- Upload cover buku (jpg/png/webp, maks 2 MB)
- CRUD penulis dan kategori
- Pencegahan hapus data yang masih dipakai (penulis/kategori yang masih punya buku)

### Peminjaman
- Pinjam buku dengan pengurangan stok otomatis (aman dari race condition lewat transaksi DB)
- Batas 3 buku aktif per siswa
- Blokir peminjaman bila masih ada denda belum dibayar
- Pengembalian buku dengan penambahan stok otomatis
- **Denda otomatis** Rp1.000/hari bila terlambat
- Penandaan buku hilang

### Denda
- Daftar dan detail denda
- Pembayaran sebagian (partial) atau lunas
- Sisa denda terhitung otomatis

### Antrean
- Masuk antrean saat stok buku habis, dengan nomor urut otomatis
- Status antrean: `waiting`, `ready`, `fulfilled`, `cancelled`

### Ulasan
- Rating 1–5 dan komentar, hanya untuk buku yang pernah dipinjam
- Satu ulasan per siswa per buku
- Ringkasan rating: rata-rata dan sebaran bintang

### SIPUS Bot
- Tanya jawab bahasa Indonesia lewat `POST /api/chat` dan halaman **SIPUS Bot** di `/web`
- Menjawab stok buku, aturan perpustakaan, serta pinjaman, denda, dan antrean milik pengguna yang sedang login
- Memakai data asli dari database; data siswa lain tidak pernah dikirim ke model
- Tenaga AI dari **SnifoxAI Gateway** (kompatibel OpenAI), API key hanya disimpan di environment variable server
- Wajib login dan dibatasi 15 pertanyaan per 15 menit
- Riwayat percakapan disimpan di browser (`localStorage`), bukan di database

### Manajemen Pengguna (Admin)
- CRUD akun, ubah role, ganti password
- Soft delete (nonaktifkan akun) agar riwayat tetap utuh
- Statistik pengguna: total pinjaman, pinjaman aktif, total denda belum dibayar

### Kualitas & Keamanan
- Validasi input di seluruh endpoint (`express-validator`)
- Error handling terpusat dengan kode status yang tepat
- Helmet (header keamanan), CORS, rate limiting (100 req/15 menit; login 10 percobaan/15 menit; SIPUS Bot 15 pertanyaan/15 menit)
- Password di-hash bcrypt
- Kredensial di environment variable

---

## Teknologi

| Komponen | Teknologi |
|---|---|
| Runtime | Node.js |
| Framework | Express.js 4 |
| Database | PostgreSQL (Supabase untuk production) |
| ORM | Sequelize 6 |
| Auth | JWT (`jsonwebtoken`) + bcryptjs |
| Upload | Multer |
| Validasi | express-validator |
| Keamanan | helmet, cors, express-rate-limit |
| Dokumentasi | Swagger UI (`swagger-ui-express`) + OpenAPI 3.0 |
| Chatbot | SnifoxAI Gateway (kompatibel OpenAI) via `fetch` bawaan Node |
| Deployment | Vercel |

---

## Struktur Folder

```
.
├── api/
│   └── index.js              # Entry point untuk Vercel (serverless)
├── docs/
│   ├── openapi.json          # Spesifikasi OpenAPI 3.0 (28 endpoint)
│   ├── erd.md                # Entity Relationship Diagram (Mermaid)
│   ├── use-case.md           # Use Case Diagram (Mermaid)
│   └── diagrams/             # Gambar ERD & use case (PNG dan SVG)
├── src/
│   ├── config/               # Koneksi DB, CORS, Swagger, SnifoxAI
│   ├── controllers/          # Logika setiap fitur
│   ├── middlewares/          # Auth, role, error, upload, rate limit
│   ├── models/               # Model Sequelize + relasi
│   ├── routes/               # Definisi endpoint
│   ├── seeders/              # Data awal
│   ├── utils/                # Helper, token, response, error
│   ├── validators/           # Aturan validasi input
│   ├── app.js                # Konfigurasi Express
│   └── server.js             # Entry point lokal
├── public/
│   └── web/                  # Tampilan web sederhana (termasuk SIPUS Bot)
├── tests/
│   └── e2e.js                # 70 pengujian otomatis seluruh alur
├── uploads/                  # File yang diupload
├── .env.example
├── vercel.json
└── package.json
```

---

## Cara Menjalankan

### 1. Prasyarat
- Node.js 18+
- PostgreSQL 14+ (lokal) atau akun Supabase

### 2. Install dependency

```bash
npm install
```

### 3. Siapkan environment variable

```bash
cp .env.example .env
```

Isi `.env`:

```env
PORT=3000
NODE_ENV=development

DB_HOST=localhost
DB_PORT=5432
DB_NAME=sipus_db
DB_USER=postgres
DB_PASSWORD=password_database_anda

JWT_SECRET=string_random_panjang
JWT_EXPIRES_IN=15m
JWT_REFRESH_SECRET=string_random_lain
JWT_REFRESH_EXPIRES_IN=7d

MAX_FILE_SIZE_MB=2
CORS_ORIGINS=*

# SIPUS Bot (SnifoxAI Gateway)
SNIFOXAI_API_KEY=snfx_api_key_anda
SNIFOXAI_BASE_URL=https://core.snifoxai.com/v1
SNIFOXAI_MODEL=nama_model_sesuai_plan
SNIFOXAI_TIMEOUT_MS=8000
```

> `SNIFOXAI_API_KEY` hanya untuk server. Jangan pernah menaruhnya di `public/web` atau meng-commit file `.env`.

### 4. Buat database

```bash
createdb sipus_db
# atau lewat psql: CREATE DATABASE sipus_db;
```

### 5. Isi data awal

```bash
npm run seed
```

### 6. Jalankan server

```bash
npm run dev
```

### 7. Cek apakah semuanya berjalan

```bash
# server harus sedang menyala di terminal lain
node tests/e2e.js
```

Hasil yang diharapkan: `70 lulus, 0 gagal`.

| Alamat | Keterangan |
|---|---|
| `http://localhost:3000` | Info API |
| `http://localhost:3000/api-docs` | Dokumentasi Swagger UI |
| `http://localhost:3000/api-docs.json` | File OpenAPI (impor ke Postman) |

---

## Akun Demo

Tersedia setelah menjalankan `npm run seed`.

| Role | Email | Password |
|---|---|---|
| Admin | `admin@sipus.test` | `Admin123!` |
| Petugas | `petugas@sipus.test` | `Petugas123!` |
| Siswa | `siswa@sipus.test` | `Siswa123!` |
| Siswa | `siti@sipus.test` | `Siswa123!` |

---

## Hak Akses Tiap Role

Semua endpoint selain register, login, dan refresh token wajib memakai access token. Role disimpan di JWT lalu dicek middleware `authorizeRole`. Register publik selalu membuat akun `siswa`; akun `petugas` dan `admin` hanya bisa dibuat oleh admin lewat `POST /api/users`.

| Role | Untuk siapa | Yang boleh dilakukan | Batasan |
|---|---|---|---|
| **siswa** | Anggota perpustakaan / peminjam buku | Melihat katalog buku, penulis, kategori, dan ulasan; meminjam buku untuk diri sendiri (maks. 3 buku aktif); mengembalikan pinjaman sendiri; masuk dan membatalkan antrean sendiri; melihat serta membayar denda sendiri; menulis ulasan untuk buku yang pernah dipinjam lalu mengubah/menghapus ulasannya sendiri; memakai SIPUS Bot dengan data miliknya sendiri. | Tidak bisa membuka data transaksi siswa lain (dibatasi di controller), mengelola katalog, memproses transaksi siswa lain, atau mengelola akun. |
| **petugas** | Pengelola perpustakaan sehari-hari | Melihat seluruh data katalog dan transaksi; menambah/mengubah buku, penulis, kategori, serta upload cover; meminjamkan buku untuk siswa; memproses pengembalian; mengubah status antrean dan membatalkan antrean siswa; membuat/mengubah denda serta memproses pembayaran denda; memakai SIPUS Bot. | Tidak bisa menghapus buku, penulis, kategori, peminjaman, atau denda; tidak bisa mengubah/menghapus ulasan siswa lain; tidak bisa mengelola akun pengguna (khusus admin). |
| **admin** | Pemilik penuh sistem | Semua hak petugas, plus melihat/membuat/mengubah/menonaktifkan/mengaktifkan kembali akun semua role; menghapus buku, penulis, kategori, riwayat peminjaman yang tidak aktif, denda, dan ulasan siapa pun; mengubah atau menghapus ulasan siswa. | Tidak bisa menurunkan role sendiri atau menonaktifkan akun sendiri. Penghapusan tetap mengikuti aturan data, misalnya pinjaman aktif tidak bisa dihapus dan pengguna dengan pinjaman aktif tidak bisa dinonaktifkan. |

Rincian yang sama dalam bentuk kartu ada di rangkuman interaktif dan PDF (`docs/rangkuman-alur-backend.html` dan `docs/rangkuman-alur-backend.pdf`, bagian 3).

---

## Daftar Endpoint

### Auth
| Method | Endpoint | Akses |
|---|---|---|
| POST | `/api/auth/register` | Publik |
| POST | `/api/auth/login` | Publik |
| POST | `/api/auth/refresh-token` | Publik |
| POST | `/api/auth/logout` | Login |
| GET | `/api/auth/me` | Login |

### Buku
| Method | Endpoint | Akses |
|---|---|---|
| GET | `/api/books` | Login |
| GET | `/api/books/:id` | Login |
| POST | `/api/books` | Admin, Petugas |
| PUT | `/api/books/:id` | Admin, Petugas |
| DELETE | `/api/books/:id` | Admin |
| POST | `/api/books/:id/cover` | Admin, Petugas |

### Penulis
| Method | Endpoint | Akses |
|---|---|---|
| GET | `/api/authors` | Login |
| GET | `/api/authors/:id` | Login |
| POST | `/api/authors` | Admin, Petugas |
| PUT | `/api/authors/:id` | Admin, Petugas |
| DELETE | `/api/authors/:id` | Admin |

### Kategori
| Method | Endpoint | Akses |
|---|---|---|
| GET | `/api/categories` | Login |
| GET | `/api/categories/:id` | Login |
| POST | `/api/categories` | Admin, Petugas |
| PUT | `/api/categories/:id` | Admin, Petugas |
| DELETE | `/api/categories/:id` | Admin |

### Peminjaman
| Method | Endpoint | Akses |
|---|---|---|
| GET | `/api/loans` | Login (siswa: miliknya) |
| GET | `/api/loans/:id` | Login (siswa: miliknya) |
| POST | `/api/loans` | Login |
| PUT | `/api/loans/:id/return` | Login (siswa: miliknya) |
| PUT | `/api/loans/:id` | Admin, Petugas |
| DELETE | `/api/loans/:id` | Admin |

### Denda
| Method | Endpoint | Akses |
|---|---|---|
| GET | `/api/fines` | Login (siswa: miliknya) |
| GET | `/api/fines/:id` | Login (siswa: miliknya) |
| POST | `/api/fines` | Admin, Petugas |
| PUT | `/api/fines/:id` | Admin, Petugas |
| PUT | `/api/fines/:id/pay` | Login (siswa: miliknya) |
| DELETE | `/api/fines/:id` | Admin |

### Antrean
| Method | Endpoint | Akses |
|---|---|---|
| GET | `/api/reservations` | Login (siswa: miliknya) |
| GET | `/api/reservations/:id` | Login (siswa: miliknya) |
| POST | `/api/reservations` | Login |
| PUT | `/api/reservations/:id` | Admin, Petugas |
| DELETE | `/api/reservations/:id` | Login (pemilik) |

### Ulasan
| Method | Endpoint | Akses |
|---|---|---|
| GET | `/api/reviews` | Login |
| GET | `/api/reviews/summary/:bookId` | Login |
| GET | `/api/reviews/:id` | Login |
| POST | `/api/reviews` | Login |
| PUT | `/api/reviews/:id` | Pemilik / Admin |
| DELETE | `/api/reviews/:id` | Pemilik / Admin |

### Pengguna
| Method | Endpoint | Akses |
|---|---|---|
| GET | `/api/users` | Admin |
| GET | `/api/users/:id` | Admin |
| POST | `/api/users` | Admin |
| PUT | `/api/users/:id` | Admin |
| DELETE | `/api/users/:id` | Admin |
| PUT | `/api/users/:id/activate` | Admin |

### SIPUS Bot
| Method | Endpoint | Akses |
|---|---|---|
| POST | `/api/chat` | Login (maks 15 pertanyaan/15 menit) |

---

## Contoh Penggunaan

### Login

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@sipus.test","password":"Admin123!"}'
```

Response:

```json
{
  "success": true,
  "message": "Login berhasil",
  "data": {
    "user": { "id": 1, "name": "Administrator Sekolah", "role": "admin" },
    "accessToken": "eyJhbGciOiJIUzI1NiIs...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIs...",
    "expiresIn": "15m"
  }
}
```

### Cari buku

```bash
curl "http://localhost:3000/api/books?search=laskar&available=true" \
  -H "Authorization: Bearer <accessToken>"
```

### Pinjam buku

```bash
curl -X POST http://localhost:3000/api/loans \
  -H "Authorization: Bearer <accessToken>" \
  -H "Content-Type: application/json" \
  -d '{"book_id":1}'
```

### Kembalikan buku

```bash
curl -X PUT http://localhost:3000/api/loans/1/return \
  -H "Authorization: Bearer <accessToken>"
```

### Upload cover buku

```bash
curl -X POST http://localhost:3000/api/books/1/cover \
  -H "Authorization: Bearer <accessToken>" \
  -F "cover=@sampul.jpg"
```

### Tanya SIPUS Bot

```bash
curl -X POST http://localhost:3000/api/chat \
  -H "Authorization: Bearer <accessToken>" \
  -H "Content-Type: application/json" \
  -d '{"message":"Stok buku Laskar Pelangi berapa?"}'
```

Response:

```json
{
  "success": true,
  "message": "SIPUS Bot menjawab",
  "data": {
    "reply": "Stok buku Laskar Pelangi tersedia 4 dari 5 di rak NV-01.",
    "model": "nama-model-snifoxai"
  }
}
```

Field `history` (opsional) bisa diisi maksimal 6 pesan sebelumnya berbentuk `{ "role": "user" | "assistant", "content": "..." }` agar bot ingat konteks percakapan.

### Format response error

```json
{
  "success": false,
  "message": "Data yang dikirim belum lengkap atau tidak sesuai",
  "details": [
    { "field": "email", "message": "Format email tidak valid" }
  ]
}
```

---

## Aturan Bisnis

| Aturan | Nilai |
|---|---|
| Lama peminjaman | 7 hari |
| Denda keterlambatan | Rp1.000 / hari |
| Maksimal buku aktif per siswa | 3 |
| Lama antrean berlaku saat buku siap | 2 hari |
| Ukuran maksimal cover | 2 MB (jpg, png, webp) |
| Masa berlaku access token | 15 menit |
| Masa berlaku refresh token | 7 hari |
| Pertanyaan SIPUS Bot | Maks 15 per 15 menit, pesan 2–500 karakter |
| Riwayat SIPUS Bot | 6 pesan terakhir dikirim ke model, disimpan di browser |

Aturan tambahan:
- Buku yang sedang dipinjam tidak bisa dihapus
- Penulis dan kategori yang masih dipakai buku tidak bisa dihapus
- Siswa dengan denda belum lunas tidak bisa meminjam buku baru
- Ulasan hanya boleh dari siswa yang pernah meminjam buku tersebut
- Admin tidak bisa menonaktifkan akunnya sendiri

---

## Dokumentasi & Diagram

| Dokumen | Lokasi | Cara lihat |
|---|---|---|
| Swagger UI | `/api-docs` | Buka di browser setelah server jalan |
| OpenAPI JSON | `docs/openapi.json` | Impor ke Postman/Insomnia |
| ERD | `docs/erd.md` | Konsep entitas, atribut, relasi, dan kardinalitas |
| ERD (gambar) | `docs/diagrams/erd.png` | Langsung tempel ke Google Docs |
| ERD (sumber) | `docs/diagrams/erd.drawio` | Dibuka di draw.io / diagrams.net |
| Use Case | `docs/use-case.md` | Penjelasan aktor serta relasi `include`/`extend` |
| Use Case (gambar) | `docs/diagrams/use-case.png` | Langsung tempel ke Google Docs |
| Use Case (sumber) | `docs/diagrams/use-case.drawio` | Dibuka di draw.io / diagrams.net |
| Rangkuman alur backend | `docs/rangkuman-alur-backend.pdf` | PDF untuk bahan belajar/presentasi |

> ERD memakai notasi Gliffy: kotak entitas, oval atribut, belah ketupat relasi, dan crow's foot untuk kardinalitas. ERD tidak memuat PK/FK/UK — itu adalah hasil pemetaan ke struktur tabel. Use case sudah direvisi dengan panah `<<include>>` untuk bagian wajib dan `<<extend>>` untuk bagian bersyarat. Gambar PNG siap ditempel ke Google Docs; link Google Docs diisi setelah diunggah.

---

## Deployment

Aplikasi sudah berjalan online:

| Alamat | Keterangan |
|---|---|
| https://sipus-api.vercel.app/ | Info API |
| https://sipus-api.vercel.app/web | **Tampilan web** (frontend) |
| https://sipus-api.vercel.app/api-docs | Dokumentasi Swagger (bisa dicoba langsung) |
| https://sipus-api.vercel.app/api/books | Contoh endpoint |
| https://github.com/coannanaufal-debug/0154_SIPUS_PWS | Repository GitHub |

### Tampilan web

Frontend sederhana ada di folder `public/` dan disajikan di `/web`. File-nya HTML, CSS, dan JavaScript biasa tanpa build, jadi mudah dijelaskan saat presentasi. Semua data diambil dari endpoint `/api` yang sama dengan Swagger. Login memakai akun demo yang sama.

Halaman yang ada: beranda (statistik), katalog buku dengan pencarian dan filter, detail buku + ulasan, peminjaman, denda, antrean, **SIPUS Bot**, serta kelola buku, pengguna, penulis, dan kategori sesuai role.

> Tampilan web dibuat sebagai nilai tambah untuk demonstrasi. Syarat project akhir adalah backend, dan Swagger tetap menjadi dokumentasi utama.

### Arsitektur deploy

| Bagian | Layanan |
|---|---|
| API / backend | Vercel (serverless, region sin1) |
| Database | Supabase PostgreSQL 17 (region sin1) |
| Penyimpanan cover | folder sementara `/tmp` (serverless) |

### Cara deploy ulang dari nol

1. **Database (Supabase)**
   - Buat project di [supabase.com](https://supabase.com)
   - Ambil kredensial dari **Project Settings → Database** (gunakan host pooler, port `6543`)
   - Isi `.env` lokal dengan kredensial tersebut, lalu jalankan `npm run seed` untuk membuat tabel dan data awal

2. **Backend (Vercel)**
   - Import repository GitHub di [vercel.com](https://vercel.com)
   - Tambahkan environment variable berikut:

   | Variable | Nilai |
   |---|---|
   | `NODE_ENV` | `production` |
   | `DB_HOST` | host pooler Supabase |
   | `DB_PORT` | `6543` |
   | `DB_NAME` | `postgres` |
   | `DB_USER` | `postgres.<project-ref>` |
   | `DB_PASSWORD` | password database |
   | `DB_SSL` | `true` |
   | `JWT_SECRET` | string acak panjang |
   | `JWT_REFRESH_SECRET` | string acak panjang lain |
   | `JWT_EXPIRES_IN` | `15m` |
   | `JWT_REFRESH_EXPIRES_IN` | `7d` |
   | `CORS_ORIGINS` | `*` atau alamat web sekolah |
   | `MAX_FILE_SIZE_MB` | `2` |
   | `SNIFOXAI_API_KEY` | API key `snfx-...` dari dashboard SnifoxAI (rahasia) |
   | `SNIFOXAI_BASE_URL` | `https://core.snifoxai.com/v1` |
   | `SNIFOXAI_MODEL` | model yang tersedia di plan key Anda |
   | `SNIFOXAI_TIMEOUT_MS` | `8000` |

   - Deploy

### Catatan penting untuk production

- **Paket `pg` harus dipanggil langsung** di `src/config/database.js`. Kalau hanya lewat Sequelize, Vercel tidak ikut membawa paket tersebut dan server error.
- **`vercel.json` tidak boleh mencampur `builds` dan `functions`.** Format yang dipakai sekarang: `functions` + `rewrites`.
- **Folder `uploads/` tidak bisa ditulisi di Vercel.** Kode otomatis memakai folder sementara `/tmp` saat terdeteksi berjalan di Vercel. File di `/tmp` hilang saat function didaur ulang, jadi untuk production sebaiknya pakai Supabase Storage atau Cloudinary.
- **Gunakan host pooler (port `6543`) untuk Supabase.** Host langsung (`db.xxx.supabase.co`) tidak bisa dihubungi dari Vercel.
- **Jalankan `npm run seed` dari lokal**, bukan dari Vercel, karena Vercel tidak menyediakan terminal.
- **Kunci SnifoxAI hanya di environment variable server.** Endpoint `/api/chat` memanggil SnifoxAI dari backend memakai `fetch`, jadi browser tidak pernah melihat API key. Batas waktu panggilan diset 8 detik agar aman di bawah `maxDuration` Vercel (10 detik).

---

## Progress Pengerjaan

| Minggu | Tanggal | Pekerjaan | Status |
|---|---|---|---|
| 1 | Minggu ke-1 | Inisialisasi project, standar kode, koneksi database, model user, model perpustakaan, seeder | Selesai |
| 2 | Minggu ke-2 | Register & login, refresh token, hak akses role, error handling, CRUD buku + pencarian, upload cover | Selesai |
| 3 | Minggu ke-3 | CRUD penulis & kategori, peminjaman, pengembalian + denda otomatis, denda | Selesai |
| 4 | Minggu ke-4 | Antrean, ulasan & rating, manajemen pengguna, validasi input, keamanan | Selesai |
| 5 | Minggu ke-5 | Swagger, konfigurasi deploy Vercel, ERD & use case, README | Selesai |
| 6 | Minggu ke-6 | Pengujian otomatis seluruh alur, perbaikan bug, dan pengecekan jalur deploy | Selesai |
| 7 | Tambahan | SIPUS Bot (SnifoxAI): endpoint `/api/chat`, tampilan chat di `/web`, OpenAPI, pengujian, dan dokumentasi | Selesai |

### Riwayat Commit

Pengerjaan dilakukan bertahap minimal 25 commit (total 77 commit), tidak di-push sekaligus.

#### Minggu Lalu (14–20 Desember 2026) — 60 commit

| # | Commit | Keterangan |
|---|---|---|
| 1 | `chore: init project express + struktur folder src` | Inisialisasi project dan struktur folder |
| 2 | `chore: setup eslint prettier editorconfig` | Standar penulisan kode |
| 3 | `feat: menyambungkan aplikasi ke database PostgreSQL` | Koneksi database lewat Sequelize |
| 4 | `feat: membuat tabel user beserta keamanan password` | Model user + bcrypt + role |
| 5 | `feat: membuat semua tabel perpustakaan dan menghubungkannya` | 8 tabel + relasi |
| 6 | `feat: mengisi database dengan data awal perpustakaan` | Seeder data demo |
| 7 | `feat: membuat fitur daftar akun dan login` | Register & login JWT |
| 8 | `feat: menambah refresh token, logout, dan lihat profil` | Refresh token rotation |
| 9 | `feat: membatasi akses endpoint sesuai role pengguna` | Middleware RBAC |
| 10 | `feat: menambahkan penanganan error yang rapi` | Global error handler |
| 11 | `feat: membuat fitur kelola buku lengkap dengan pencarian` | CRUDS buku |
| 12 | `feat: menambah upload cover buku` | Multer upload |
| 13 | `feat: membuat fitur kelola penulis buku` | CRUDS penulis |
| 14 | `feat: membuat fitur kelola kategori buku` | CRUDS kategori |
| 15 | `feat: membuat fitur peminjaman buku` | Peminjaman + transaksi DB |
| 16 | `feat: membuat fitur pengembalian buku dan denda otomatis` | Pengembalian + denda |
| 17 | `feat: membuat fitur denda keterlambatan` | CRUDS denda + pembayaran |
| 18 | `feat: membuat fitur antrean ketika buku habis` | Reservasi |
| 19 | `feat: membuat fitur ulasan dan rating buku` | CRUDS ulasan |
| 20 | `feat: membuat fitur kelola akun pengguna oleh admin` | Manajemen user |
| 21 | `feat: menambahkan pengecekan data di semua endpoint` | Validasi input |
| 22 | `feat: menambahkan lapisan keamanan pada server` | Helmet, CORS, rate limit |
| 23 | `docs: menambahkan dokumentasi API dengan Swagger` | OpenAPI + Swagger UI |
| 24 | `chore: menyiapkan project agar bisa online di Vercel` | Deployment |
| 25 | `docs: menambahkan ERD dan use case diagram` | Diagram wajib |
| 26 | `docs: menulis README lengkap dengan progress dan daftar endpoint` | Dokumentasi project |
| 27 | `chore: memperbarui konfigurasi eslint ke format terbaru` | Pemeriksaan kode |
| 28 | `test: menambahkan pengujian otomatis untuk semua alur utama` | 67 pengujian otomatis |
| 29 | `fix: memperbaiki beberapa bug yang ditemukan saat pengujian` | Perbaikan bug |
| 30 | `fix: memperbaiki jalur deploy dan pengujian setelah pengecekan akhir` | Perbaikan deploy |
| 31 | `docs: memperbarui README sesuai hasil akhir pengerjaan` | Sinkronisasi dokumentasi |
| 32 | `test: membuat pengujian bisa dijalankan berulang tanpa bentrok` | Pengujian stabil |
| 33 | `docs: menyinkronkan README dengan jumlah commit terakhir` | Sinkronisasi dokumentasi |
| 34 | `docs: menambahkan gambar ERD dan use case dalam format PNG` | Gambar diagram siap tempel |
| 35 | `docs: memperbarui README dengan gambar diagram` | Pembaruan dokumentasi |
| 36 | `docs: menyesuaikan README dengan jumlah commit terakhir` | Sinkronisasi dokumentasi |
| 37 | `fix: menyesuaikan penyimpanan upload agar bisa jalan di Vercel` | Upload di serverless |
| 38 | `fix: memperbaiki deploy agar aplikasi bisa jalan di Vercel` | Perbaikan deploy |
| 39 | `docs: mencatat alamat online dan panduan deploy di README` | Panduan deployment |
| 40 | `docs: membetulkan jumlah total commit di README` | Sinkronisasi dokumentasi |
| 41 | `feat: menambahkan tampilan web untuk mencoba API` | Frontend |
| 42 | `chore: menyesuaikan eslint untuk kode javascript di browser` | Konfigurasi lint |
| 43 | `docs: menambahkan alamat dan penjelasan tampilan web` | Dokumentasi web |
| 44 | `fix: memindahkan file web agar alamat API utama tidak tertimpa` | Perbaikan jalur web |
| 45 | `docs: menyinkronkan README dengan jumlah commit akhir` | Sinkronisasi dokumentasi |
| 46 | `fix: memperbaiki alamat file css dan javascript pada tampilan web` | Perbaikan frontend |
| 47 | `docs: menyinkronkan jumlah commit setelah perbaikan frontend` | Sinkronisasi dokumentasi |
| 48 | `fix: memperbaiki tampilan swagger yang kosong di Vercel` | Perbaikan dokumentasi |
| 49 | `docs: menyinkronkan jumlah commit setelah perbaikan swagger` | Sinkronisasi dokumentasi |
| 50 | `docs: menggambar ulang ERD dan use case` | Revisi diagram |
| 51 | `docs: menambahkan PDF rangkuman alur backend` | Rangkuman PDF |
| 52 | `docs: memperbarui README dan jumlah commit` | Sinkronisasi dokumentasi |
| 53 | `docs: mengubah ERD menjadi konseptual sesuai Gliffy` | Revisi ERD |
| 54 | `docs: memperbarui PDF dan README setelah revisi ERD` | Sinkronisasi dokumentasi |
| 55 | `docs: menambahkan ERD baru ke dalam dokumentasi` | ERD dari pengguna |
| 56 | `docs: menyamakan atribut ERD dengan kolom database` | Penyesuaian ERD |
| 57 | `docs: memperbarui PDF setelah ERD disesuaikan` | Sinkronisasi dokumentasi |
| 58 | `docs: membetulkan jumlah commit di README` | Sinkronisasi dokumentasi |
| 59 | `docs: memperbesar resolusi gambar ERD` | ERD lebih tajam |
| 60 | `docs: menyederhanakan bahasa dan membuat rangkuman interaktif` | Rangkuman interaktif |

#### Minggu Ini (21–27 Desember 2026) — 17 commit

| # | Commit | Keterangan |
|---|---|---|
| 61 | `docs: menambahkan cuplikan kode di setiap alur` | Penjelasan kode |
| 62 | `feat: menyiapkan koneksi SnifoxAI dan validasi pesan SIPUS Bot` | Koneksi AI + validasi |
| 63 | `feat: menambahkan endpoint SIPUS Bot dengan data perpustakaan` | Endpoint `/api/chat` |
| 64 | `docs: mendokumentasikan endpoint SIPUS Bot di OpenAPI` | Dokumentasi Swagger |
| 65 | `feat: menambahkan halaman chat SIPUS Bot di tampilan web` | Halaman chat di `/web` |
| 66 | `chore: mengabaikan aset Swagger saat menjalankan lint` | Konfigurasi lint |
| 67 | `test: menambahkan pengujian endpoint dan tampilan SIPUS Bot` | Pengujian SIPUS Bot |
| 68 | `docs: menambahkan dokumentasi SIPUS Bot di README dan rangkuman` | Dokumentasi SIPUS Bot |
| 69 | `fix: menghitung keterlambatan pinjaman berdasarkan tanggal saja` | Perbaikan tanggal jatuh tempo |
| 70 | `docs: memperbarui riwayat commit setelah perbaikan tanggal jatuh tempo` | Pembaruan riwayat commit |
| 71 | `fix: membuat SIPUS Bot menjawab teks polos tanpa markdown` | Jawaban bot lebih rapi |
| 72 | `feat: menambahkan maskot robot-buku beranimasi di SIPUS Bot` | Maskot SIPUS Bot |
| 73 | `docs: menambahkan screenshot tampilan SIPUS Bot` | Screenshot maskot desktop & mobile |
| 74 | `docs: menambahkan bagian maskot di rangkuman dan PDF` | Bagian maskot di PDF |
| 75 | `docs: menambahkan rincian hak akses tiap role` | Penjelasan role siswa, petugas, admin |
| 76 | `docs: memisahkan riwayat commit minggu lalu dan minggu ini` | Pemisahan riwayat per minggu |
| 77 | `feat: menambahkan 10 judul buku contoh ke katalog` | Katalog jadi 20 judul buku |

---

## Lisensi

MIT — dibuat untuk keperluan akademik.
