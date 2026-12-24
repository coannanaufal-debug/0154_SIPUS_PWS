require('dotenv').config();
const { sequelize, User, Author, Category, Book, Loan, Review } = require('../models');

/**
 * Seeder: mengisi database dengan data awal supaya project bisa langsung
 * dicoba tanpa input manual. Aman dijalankan berulang (data lama dibersihkan dulu).
 */
const users = [
  {
    name: 'Administrator Sekolah',
    email: 'admin@sipus.test',
    password: 'Admin123!',
    role: 'admin',
    phone: '081200000001',
  },
  {
    name: 'Bu Rina Pustakawan',
    email: 'petugas@sipus.test',
    password: 'Petugas123!',
    role: 'petugas',
    phone: '081200000002',
  },
  {
    name: 'Budi Santoso',
    email: 'siswa@sipus.test',
    password: 'Siswa123!',
    role: 'siswa',
    nisn: '0051234567',
    phone: '081200000003',
  },
  {
    name: 'Siti Aminah',
    email: 'siti@sipus.test',
    password: 'Siswa123!',
    role: 'siswa',
    nisn: '0051234568',
    phone: '081200000004',
  },
];

const authors = [
  { name: 'Andrea Hirata', nationality: 'Indonesia', birth_year: 1967 },
  { name: 'Pramoedya Ananta Toer', nationality: 'Indonesia', birth_year: 1925 },
  { name: 'Dee Lestari', nationality: 'Indonesia', birth_year: 1976 },
  { name: 'Tere Liye', nationality: 'Indonesia', birth_year: 1979 },
  { name: 'Robert T. Kiyosaki', nationality: 'Amerika Serikat', birth_year: 1947 },
];

const categories = [
  { name: 'Novel', slug: 'novel', description: 'Karya fiksi panjang' },
  { name: 'Sains', slug: 'sains', description: 'Buku pelajaran dan pengetahuan alam' },
  { name: 'Sejarah', slug: 'sejarah', description: 'Buku sejarah dan biografi' },
  { name: 'Teknologi', slug: 'teknologi', description: 'Komputer dan pemrograman' },
  { name: 'Non-Fiksi', slug: 'non-fiksi', description: 'Buku pengembangan diri dan bisnis' },
];

async function seed() {
  try {
    await sequelize.authenticate();
    console.log('[seed] terhubung ke database');

    // Buat tabel sesuai model bila belum ada
    await sequelize.sync({ alter: false });
    console.log('[seed] struktur tabel siap');

    // Kosongkan tabel dan reset nomor ID supaya data demo selalu sama.
    // Urutan mengikuti foreign key (anak dulu, induk belakangan).
    await sequelize.query(
      'TRUNCATE TABLE "reservations", "reviews", "fines", "loans", "books", "categories", "authors", "users" RESTART IDENTITY CASCADE'
    );
    console.log('[seed] data lama dibersihkan dan nomor ID direset');

    const createdUsers = await User.bulkCreate(users, { individualHooks: true });
    const createdAuthors = await Author.bulkCreate(authors);
    const createdCategories = await Category.bulkCreate(categories);
    console.log(`[seed] ${createdUsers.length} user, ${createdAuthors.length} penulis, ${createdCategories.length} kategori`);

    const books = [
      {
        title: 'Laskar Pelangi',
        isbn: '9789793062792',
        author_id: createdAuthors[0].id,
        category_id: createdCategories[0].id,
        publisher: 'Bentang Pustaka',
        publish_year: 2005,
        shelf_code: 'NV-01',
        synopsis: 'Kisah sepuluh anak Belitung yang berjuang menempuh pendidikan.',
        stock_total: 5,
        stock_available: 5,
      },
      {
        title: 'Bumi Manusia',
        isbn: '9789799731234',
        author_id: createdAuthors[1].id,
        category_id: createdCategories[0].id,
        publisher: 'Lentera Dipantara',
        publish_year: 1980,
        shelf_code: 'NV-02',
        synopsis: 'Kehidupan Minke pada masa kolonial Belanda.',
        stock_total: 3,
        stock_available: 3,
      },
      {
        title: 'Perahu Kertas',
        isbn: '9786020331949',
        author_id: createdAuthors[2].id,
        category_id: createdCategories[0].id,
        publisher: 'Bentang Pustaka',
        publish_year: 2009,
        shelf_code: 'NV-03',
        synopsis: 'Persahabatan dan mimpi dua remaja.',
        stock_total: 4,
        stock_available: 4,
      },
      {
        title: 'Hujan',
        isbn: '9786024246102',
        author_id: createdAuthors[3].id,
        category_id: createdCategories[0].id,
        publisher: 'Gramedia',
        publish_year: 2016,
        shelf_code: 'NV-04',
        synopsis: 'Kisah Lail dan Esok di masa depan.',
        stock_total: 2,
        stock_available: 2,
      },
      {
        title: 'Rich Dad Poor Dad',
        isbn: '9781612680194',
        author_id: createdAuthors[4].id,
        category_id: createdCategories[4].id,
        publisher: 'Plata Publishing',
        publish_year: 1997,
        shelf_code: 'NF-01',
        synopsis: 'Dua pandangan berbeda tentang uang dan investasi.',
        stock_total: 3,
        stock_available: 3,
      },
      {
        title: 'Sejarah Indonesia Modern',
        isbn: '9789792226935',
        author_id: createdAuthors[1].id,
        category_id: createdCategories[2].id,
        publisher: 'Kepustakaan Populer Gramedia',
        publish_year: 2008,
        shelf_code: 'SJ-01',
        synopsis: 'Perjalanan Indonesia dari masa kolonial hingga reformasi.',
        stock_total: 2,
        stock_available: 2,
      },
      {
        title: 'Sains untuk SMP Kelas VIII',
        isbn: '9786022981234',
        author_id: createdAuthors[2].id,
        category_id: createdCategories[1].id,
        publisher: 'Erlangga',
        publish_year: 2021,
        shelf_code: 'SN-01',
        synopsis: 'Buku pendamping pelajaran IPA tingkat SMP.',
        stock_total: 10,
        stock_available: 10,
      },
      {
        title: 'Dasar Pemrograman Web',
        isbn: '9786230000001',
        author_id: createdAuthors[3].id,
        category_id: createdCategories[3].id,
        publisher: 'Informatika',
        publish_year: 2022,
        shelf_code: 'TK-01',
        synopsis: 'HTML, CSS, JavaScript, dan dasar backend.',
        stock_total: 6,
        stock_available: 6,
      },
      {
        title: 'Basis Data untuk Pemula',
        isbn: '9786230000002',
        author_id: createdAuthors[3].id,
        category_id: createdCategories[3].id,
        publisher: 'Informatika',
        publish_year: 2023,
        shelf_code: 'TK-02',
        synopsis: 'Pengenalan SQL dan perancangan basis data.',
        stock_total: 4,
        stock_available: 4,
      },
      {
        title: 'Negeri 5 Menara',
        isbn: '9789792248760',
        author_id: createdAuthors[0].id,
        category_id: createdCategories[0].id,
        publisher: 'Gramedia',
        publish_year: 2009,
        shelf_code: 'NV-05',
        synopsis: 'Enam santri dan impian menara dunia.',
        stock_total: 3,
        stock_available: 3,
      },
      {
        title: 'Sang Pemimpi',
        isbn: '9786020331956',
        author_id: createdAuthors[0].id,
        category_id: createdCategories[0].id,
        publisher: 'Bentang Pustaka',
        publish_year: 2006,
        shelf_code: 'NV-06',
        synopsis: 'Perjalanan Ikal dan Arai mengejar mimpi sampai ke luar negeri.',
        stock_total: 4,
        stock_available: 4,
      },
      {
        title: 'Edensor',
        isbn: '9786020331963',
        author_id: createdAuthors[0].id,
        category_id: createdCategories[0].id,
        publisher: 'Bentang Pustaka',
        publish_year: 2007,
        shelf_code: 'NV-07',
        synopsis: 'Ikal dan kawan-kawan menjelajahi Eropa untuk menemukan cinta dan arti pulang.',
        stock_total: 3,
        stock_available: 3,
      },
      {
        title: 'Maryamah Karpov',
        isbn: '9786020331970',
        author_id: createdAuthors[0].id,
        category_id: createdCategories[0].id,
        publisher: 'Bentang Pustaka',
        publish_year: 2008,
        shelf_code: 'NV-08',
        synopsis: 'Penutup kisah Laskar Pelangi tentang kesetiaan dan kampung halaman.',
        stock_total: 3,
        stock_available: 3,
      },
      {
        title: 'Anak Semua Bangsa',
        isbn: '9786020331987',
        author_id: createdAuthors[1].id,
        category_id: createdCategories[0].id,
        publisher: 'Hasta Mitra',
        publish_year: 1980,
        shelf_code: 'NV-09',
        synopsis: 'Minke berhadapan dengan pergolakan zaman dan penderitaan rakyat kecil.',
        stock_total: 3,
        stock_available: 3,
      },
      {
        title: 'Jejak Langkah',
        isbn: '9786020331994',
        author_id: createdAuthors[1].id,
        category_id: createdCategories[0].id,
        publisher: 'Hasta Mitra',
        publish_year: 1985,
        shelf_code: 'NV-10',
        synopsis: 'Perjalanan Minke dari pelajar menjadi pejuang di masa pergerakan nasional.',
        stock_total: 2,
        stock_available: 2,
      },
      {
        title: 'Supernova: Ksatria, Puteri, dan Bintang Jatuh',
        isbn: '9786020332007',
        author_id: createdAuthors[2].id,
        category_id: createdCategories[0].id,
        publisher: 'Truedee Books',
        publish_year: 2001,
        shelf_code: 'NV-11',
        synopsis: 'Pertemuan seorang arsitek dan penulis yang membahas cinta, sains, dan spiritualitas.',
        stock_total: 3,
        stock_available: 3,
      },
      {
        title: 'Filosofi Kopi',
        isbn: '9786020332014',
        author_id: createdAuthors[2].id,
        category_id: createdCategories[0].id,
        publisher: 'Truedee Books',
        publish_year: 2006,
        shelf_code: 'NV-12',
        synopsis: 'Kumpulan cerita tentang kopi, pilihan hidup, dan pencarian makna.',
        stock_total: 4,
        stock_available: 4,
      },
      {
        title: 'Hafalan Shalat Delisa',
        isbn: '9786020332021',
        author_id: createdAuthors[3].id,
        category_id: createdCategories[0].id,
        publisher: 'Republika',
        publish_year: 2005,
        shelf_code: 'NV-13',
        synopsis: 'Kisah Delisa yang belajar makna ikhlas setelah musibah tsunami Aceh.',
        stock_total: 3,
        stock_available: 3,
      },
      {
        title: 'Pulang',
        isbn: '9786020332038',
        author_id: createdAuthors[3].id,
        category_id: createdCategories[0].id,
        publisher: 'Republika',
        publish_year: 2015,
        shelf_code: 'NV-14',
        synopsis: 'Kisah Bujang yang meninggalkan kampung halaman dan kembali mencari jati diri.',
        stock_total: 4,
        stock_available: 4,
      },
      {
        title: "Rich Dad's Cashflow Quadrant",
        isbn: '9786020332045',
        author_id: createdAuthors[4].id,
        category_id: createdCategories[4].id,
        publisher: 'Plata Publishing',
        publish_year: 1998,
        shelf_code: 'NF-02',
        synopsis: 'Empat kuadran cara mendapatkan penghasilan: karyawan, wiraswasta, pemilik usaha, dan investor.',
        stock_total: 3,
        stock_available: 3,
      },
    ];

    const createdBooks = await Book.bulkCreate(books);
    console.log(`[seed] ${createdBooks.length} buku ditambahkan`);

    // Contoh satu peminjaman aktif agar data relasi langsung terlihat
    const today = new Date();
    const due = new Date(today);
    due.setDate(due.getDate() + Loan.LOAN_DAYS);

    await Loan.create({
      user_id: createdUsers[2].id,
      book_id: createdBooks[0].id,
      officer_id: createdUsers[1].id,
      loan_date: today.toISOString().slice(0, 10),
      due_date: due.toISOString().slice(0, 10),
      status: 'borrowed',
    });
    await createdBooks[0].decrement('stock_available', { by: 1 });

    await Review.create({
      user_id: createdUsers[2].id,
      book_id: createdBooks[1].id,
      rating: 5,
      comment: 'Buku wajib baca untuk pelajaran sejarah.',
    });

    console.log('[seed] contoh peminjaman dan ulasan dibuat');
    console.log('\nAkun demo:');
    users.forEach((u) => console.log(`  ${u.role.padEnd(8)} | ${u.email} | ${u.password}`));
    console.log('\n[seed] selesai');
    process.exit(0);
  } catch (error) {
    console.error('[seed] gagal:', error.message);
    process.exit(1);
  }
}

seed();
