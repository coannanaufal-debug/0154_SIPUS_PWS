require('dotenv').config();

// Uji alur utama SIPUS API end-to-end
const BASE = `http://127.0.0.1:${process.env.PORT || 3010}`;

let pass = 0;
let fail = 0;
const results = [];

function check(name, condition, extra = '') {
  if (condition) {
    pass++;
    results.push(`PASS  ${name}`);
  } else {
    fail++;
    results.push(`FAIL  ${name} ${extra}`);
  }
}

async function req(method, path, body, token, isForm = false) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body && !isForm) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
  });

  let json = null;
  try {
    json = await res.json();
  } catch {
    json = null;
  }
  return { status: res.status, body: json };
}

(async () => {
  const root = await req('GET', '/');
  check('GET / mengembalikan info API', root.status === 200 && root.body.success === true);

  const docs = await fetch(`${BASE}/api-docs.json`);
  check('Dokumentasi OpenAPI dapat diakses', docs.status === 200);
  const spec = await docs.json();
  check(
    'OpenAPI punya 28 path',
    Object.keys(spec.paths).length === 28,
    `(${Object.keys(spec.paths).length})`
  );

  const ui = await fetch(`${BASE}/api-docs/`);
  check('Swagger UI dapat dibuka', ui.status === 200);

  const badLogin = await req('POST', '/api/auth/login', {
    email: 'admin@sipus.test',
    password: 'salah',
  });
  check('Login dengan password salah ditolak (401)', badLogin.status === 401, `status=${badLogin.status}`);

  const badReg = await req('POST', '/api/auth/register', { email: 'bukan-email', password: '123' });
  check('Register dengan data tidak valid ditolak (422)', badReg.status === 422, `status=${badReg.status}`);
  check('Pesan validasi menyebut kolom yang salah', Array.isArray(badReg.body?.details));

  const adminLogin = await req('POST', '/api/auth/login', {
    email: 'admin@sipus.test',
    password: 'Admin123!',
  });
  check('Login admin berhasil', adminLogin.status === 200, `status=${adminLogin.status}`);
  const adminToken = adminLogin.body?.data?.accessToken;
  const adminRefresh = adminLogin.body?.data?.refreshToken;
  check('Login mengembalikan access token', !!adminToken);
  check('Login mengembalikan refresh token', !!adminRefresh);
  check('Login tidak membocorkan password', adminLogin.body?.data?.user?.password === undefined);

  const noToken = await req('GET', '/api/books');
  check('Akses tanpa token ditolak (401)', noToken.status === 401, `status=${noToken.status}`);

  const me = await req('GET', '/api/auth/me', null, adminToken);
  check('GET /auth/me mengembalikan profil', me.status === 200 && me.body.data.email === 'admin@sipus.test');
  check('OpenAPI mendokumentasikan endpoint SIPUS Bot', !!spec.paths['/api/chat']?.post);

  const chatNoToken = await req('POST', '/api/chat', { message: 'Halo SIPUS Bot' });
  check(
    'SIPUS Bot tanpa token ditolak (401)',
    chatNoToken.status === 401,
    `status=${chatNoToken.status}`
  );

  const chatShort = await req('POST', '/api/chat', { message: 'a' }, adminToken);
  check(
    'SIPUS Bot menolak pesan terlalu pendek (422)',
    chatShort.status === 422,
    `status=${chatShort.status}`
  );

  const refreshed = await req('POST', '/api/auth/refresh-token', { refreshToken: adminRefresh });
  check('Refresh token berhasil', refreshed.status === 200 && !!refreshed.body?.data?.accessToken);
  const reused = await req('POST', '/api/auth/refresh-token', { refreshToken: adminRefresh });
  check(
    'Refresh token lama tidak bisa dipakai ulang (rotation)',
    reused.status === 401,
    `status=${reused.status}`
  );

  const books = await req('GET', '/api/books?limit=5', null, adminToken);
  check('GET /api/books berhasil', books.status === 200 && books.body.data.length > 0);
  check('Pagination terisi', books.body.pagination?.total >= 10);

  const search = await req('GET', '/api/books?search=laskar', null, adminToken);
  check('Pencarian judul berhasil', search.status === 200 && search.body.data.length === 1);

  const notFound = await req('GET', '/api/books?search=zzzznotexist', null, adminToken);
  check('Pencarian tanpa hasil mengembalikan kosong', notFound.body.data.length === 0);

  const detail = await req('GET', '/api/books/1', null, adminToken);
  check(
    'Detail buku menyertakan penulis dan kategori',
    !!(detail.body?.data?.author && detail.body?.data?.category)
  );

  const book404 = await req('GET', '/api/books/9999', null, adminToken);
  check('Buku tidak ditemukan mengembalikan 404', book404.status === 404, `status=${book404.status}`);

  const newBook = await req(
    'POST',
    '/api/books',
    {
      title: 'Buku Uji Otomatis',
      author_id: 1,
      category_id: 1,
      stock_total: 2,
      publish_year: 2025,
    },
    adminToken
  );
  check(
    'Tambah buku berhasil (201)',
    newBook.status === 201,
    `status=${newBook.status} ${JSON.stringify(newBook.body).slice(0, 200)}`
  );
  const newBookId = newBook.body?.data?.id;
  check('Stok tersedia sama dengan stok total', newBook.body?.data?.stock_available === 2);

  const invalidBook = await req('POST', '/api/books', { title: '' }, adminToken);
  check('Tambah buku tanpa data wajib ditolak (422)', invalidBook.status === 422, `status=${invalidBook.status}`);

  const updateBook = await req('PUT', `/api/books/${newBookId}`, { title: 'Buku Uji Sudah Diubah' }, adminToken);
  check(
    'Ubah buku berhasil',
    updateBook.status === 200 && updateBook.body.data.title === 'Buku Uji Sudah Diubah'
  );

  const siswaLogin = await req('POST', '/api/auth/login', {
    email: 'siswa@sipus.test',
    password: 'Siswa123!',
  });
  const siswaToken = siswaLogin.body?.data?.accessToken;
  check('Login siswa berhasil', siswaLogin.status === 200);

  const siswaCreate = await req('POST', '/api/books', { title: 'X', author_id: 1, category_id: 1 }, siswaToken);
  check('Siswa tidak boleh menambah buku (403)', siswaCreate.status === 403, `status=${siswaCreate.status}`);

  const siswaUsers = await req('GET', '/api/users', null, siswaToken);
  check(
    'Siswa tidak boleh melihat daftar pengguna (403)',
    siswaUsers.status === 403,
    `status=${siswaUsers.status}`
  );

  const authors = await req('GET', '/api/authors?search=hira', null, adminToken);
  check('Cari penulis berhasil', authors.status === 200 && authors.body.data.length >= 1);

  const delAuthor = await req('DELETE', '/api/authors/1', null, adminToken);
  check(
    'Penulis yang masih punya buku tidak bisa dihapus (409)',
    delAuthor.status === 409,
    `status=${delAuthor.status}`
  );

  const catName = `Kategori Uji ${Date.now()}`;
  const newCat = await req('POST', '/api/categories', { name: catName }, adminToken);
  check('Tambah kategori berhasil', newCat.status === 201, `status=${newCat.status}`);
  const dupCat = await req('POST', '/api/categories', { name: catName }, adminToken);
  check('Kategori duplikat ditolak (409)', dupCat.status === 409, `status=${dupCat.status}`);

  const loan = await req('POST', '/api/loans', { book_id: 2 }, siswaToken);
  check(
    'Siswa berhasil meminjam buku (201)',
    loan.status === 201,
    `status=${loan.status} ${JSON.stringify(loan.body).slice(0, 200)}`
  );
  const loanId = loan.body?.data?.id;

  const bookAfter = await req('GET', '/api/books/2', null, adminToken);
  check(
    'Stok berkurang setelah dipinjam',
    bookAfter.body.data.stock_available === 2,
    `stock=${bookAfter.body.data.stock_available}`
  );

  const dupLoan = await req('POST', '/api/loans', { book_id: 2 }, siswaToken);
  check('Tidak bisa meminjam buku yang sama dua kali (409)', dupLoan.status === 409, `status=${dupLoan.status}`);

  const myLoans = await req('GET', '/api/loans', null, siswaToken);
  check(
    'Siswa hanya melihat pinjamannya sendiri',
    myLoans.status === 200 && myLoans.body.data.every((l) => l.member?.email === 'siswa@sipus.test')
  );

  const returned = await req('PUT', `/api/loans/${loanId}/return`, null, siswaToken);
  check(
    'Pengembalian buku berhasil',
    returned.status === 200,
    `status=${returned.status} ${JSON.stringify(returned.body).slice(0, 200)}`
  );

  const bookRestored = await req('GET', '/api/books/2', null, adminToken);
  check(
    'Stok kembali setelah dikembalikan',
    bookRestored.body.data.stock_available === 3,
    `stock=${bookRestored.body.data.stock_available}`
  );

  const doubleReturn = await req('PUT', `/api/loans/${loanId}/return`, null, siswaToken);
  check(
    'Tidak bisa mengembalikan dua kali (409)',
    doubleReturn.status === 409,
    `status=${doubleReturn.status}`
  );

  const { sequelize } = require('../src/models');
  const lateBook = await req(
    'POST',
    '/api/books',
    { title: 'Buku Terlambat', author_id: 1, category_id: 1, stock_total: 1 },
    adminToken
  );
  const loan2 = await req('POST', '/api/loans', { book_id: lateBook.body.data.id }, siswaToken);
  check('Peminjaman untuk uji denda berhasil dibuat', loan2.status === 201, `status=${loan2.status}`);
  await sequelize.query(`UPDATE loans SET due_date = CURRENT_DATE - 3 WHERE id = ${loan2.body.data.id}`);
  const lateReturn = await req('PUT', `/api/loans/${loan2.body.data.id}/return`, null, siswaToken);
  check(
    'Pengembalian terlambat membuat denda otomatis',
    lateReturn.status === 200 && !!lateReturn.body?.data?.fine,
    `status=${lateReturn.status} ${JSON.stringify(lateReturn.body).slice(0, 200)}`
  );
  const fineAmount = lateReturn.body?.data?.fine?.amount;
  check('Nominal denda sesuai (3 hari x Rp1.000)', fineAmount === 3000, `amount=${fineAmount}`);

  const fines = await req('GET', '/api/fines', null, siswaToken);
  check('Siswa bisa melihat daftarnya sendiri', fines.status === 200 && fines.body.data.length >= 1);

  const pay = await req(
    'PUT',
    `/api/fines/${lateReturn.body.data.fine.id}/pay`,
    { amount: 1000 },
    siswaToken
  );
  check(
    'Pembayaran sebagian berhasil',
    pay.status === 200 && pay.body.data.status === 'partial',
    `status=${pay.status}`
  );

  const overPay = await req(
    'PUT',
    `/api/fines/${lateReturn.body.data.fine.id}/pay`,
    { amount: 99999 },
    siswaToken
  );
  check('Pembayaran melebihi sisa ditolak (422)', overPay.status === 422, `status=${overPay.status}`);

  const payOff = await req(
    'PUT',
    `/api/fines/${lateReturn.body.data.fine.id}/pay`,
    { amount: 2000 },
    siswaToken
  );
  check('Pelunasan denda mengubah status jadi paid', payOff.status === 200 && payOff.body.data.status === 'paid');

  const review = await req(
    'POST',
    '/api/reviews',
    { book_id: lateBook.body.data.id, rating: 4, comment: 'Bagus' },
    siswaToken
  );
  check(
    'Ulasan untuk buku yang pernah dipinjam berhasil',
    review.status === 201,
    `status=${review.status} ${JSON.stringify(review.body).slice(0, 200)}`
  );

  const dupReview = await req('POST', '/api/reviews', { book_id: lateBook.body.data.id, rating: 5 }, siswaToken);
  check('Ulasan ganda ditolak (409)', dupReview.status === 409, `status=${dupReview.status}`);

  const notBorrowed = await req('POST', '/api/reviews', { book_id: 9, rating: 5 }, siswaToken);
  check(
    'Ulasan buku yang belum dipinjam ditolak (403)',
    notBorrowed.status === 403,
    `status=${notBorrowed.status}`
  );

  const summary = await req('GET', `/api/reviews/summary/${lateBook.body.data.id}`, null, adminToken);
  check(
    'Ringkasan rating terhitung',
    summary.status === 200 && typeof summary.body.data.average_rating === 'number',
    JSON.stringify(summary.body?.data?.average_rating)
  );

  const bukuHabis = await req(
    'POST',
    '/api/books',
    { title: 'Buku Stok Habis', author_id: 1, category_id: 1, stock_total: 1 },
    adminToken
  );
  const habisId = bukuHabis.body.data.id;
  const sitiLogin = await req('POST', '/api/auth/login', {
    email: 'siti@sipus.test',
    password: 'Siswa123!',
  });
  const sitiToken = sitiLogin.body?.data?.accessToken;

  const loanHabis = await req('POST', '/api/loans', { book_id: habisId }, siswaToken);
  check('Peminjaman buku stok terakhir berhasil', loanHabis.status === 201, `status=${loanHabis.status} ${JSON.stringify(loanHabis.body).slice(0,200)}`);
  const resv = await req('POST', '/api/reservations', { book_id: habisId }, sitiToken);
  check(
    'Masuk antrean saat stok habis berhasil (201)',
    resv.status === 201,
    `status=${resv.status} ${JSON.stringify(resv.body).slice(0, 200)}`
  );
  check('Nomor antrean pertama = 1', resv.body?.data?.queue_number === 1);

  const resvAgain = await req('POST', '/api/reservations', { book_id: habisId }, sitiToken);
  check('Antrean ganda untuk buku sama ditolak (409)', resvAgain.status === 409, `status=${resvAgain.status}`);

  const resvOnAvailable = await req('POST', '/api/reservations', { book_id: 1 }, sitiToken);
  check(
    'Antrean ditolak jika stok masih ada (400)',
    resvOnAvailable.status === 400,
    `status=${resvOnAvailable.status}`
  );

  const users = await req('GET', '/api/users', null, adminToken);
  check('Admin bisa melihat daftar pengguna', users.status === 200 && users.body.pagination.total >= 4);
  check('Daftar pengguna tidak memuat password', users.body.data.every((u) => u.password === undefined));

  const petugasEmail = `petugas${Date.now()}@sipus.test`;
  const newUser = await req(
    'POST',
    '/api/users',
    {
      name: 'Petugas Baru',
      email: petugasEmail,
      password: 'Petugas123!',
      role: 'petugas',
    },
    adminToken
  );
  check(
    'Admin bisa membuat akun petugas',
    newUser.status === 201,
    `status=${newUser.status} ${JSON.stringify(newUser.body).slice(0, 150)}`
  );
  const newUserId = newUser.body?.data?.id;

  const loginNew = await req('POST', '/api/auth/login', {
    email: petugasEmail,
    password: 'Petugas123!',
  });
  check('Akun baru bisa login', loginNew.status === 200);

  const deactivate = await req('DELETE', `/api/users/${newUserId}`, null, adminToken);
  check('Admin bisa menonaktifkan akun', deactivate.status === 200, `status=${deactivate.status}`);

  const loginInactive = await req('POST', '/api/auth/login', {
    email: petugasEmail,
    password: 'Petugas123!',
  });
  check(
    'Akun nonaktif tidak bisa login (403)',
    loginInactive.status === 403,
    `status=${loginInactive.status}`
  );

  const activate = await req('PUT', `/api/users/${newUserId}/activate`, null, adminToken);
  check('Admin bisa mengaktifkan kembali akun', activate.status === 200, `status=${activate.status}`);

  const selfDeactivate = await req('DELETE', '/api/users/1', null, adminToken);
  check(
    'Admin tidak bisa menonaktifkan akunnya sendiri (400)',
    selfDeactivate.status === 400,
    `status=${selfDeactivate.status}`
  );

  const logout = await req('POST', '/api/auth/logout', null, adminToken);
  check('Logout berhasil', logout.status === 200, `status=${logout.status}`);

  const refreshAfterLogout = await req('POST', '/api/auth/refresh-token', {
    refreshToken: adminRefresh,
  });
  check(
    'Refresh token tidak berlaku setelah logout',
    refreshAfterLogout.status === 401,
    `status=${refreshAfterLogout.status}`
  );

  const unknown = await req('GET', '/api/tidak-ada', null, adminToken);
  check('Endpoint tidak dikenal mengembalikan 404', unknown.status === 404, `status=${unknown.status}`);

  const form = new FormData();
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64'
  );
  form.append('cover', new Blob([png], { type: 'image/png' }), 'cover.png');
  const upload = await fetch(`${BASE}/api/books/${newBookId}/cover`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: form,
  });
  const uploadJson = await upload.json();
  check(
    'Upload cover buku berhasil',
    upload.status === 200 && !!uploadJson?.data?.cover_url,
    `status=${upload.status} ${JSON.stringify(uploadJson).slice(0, 200)}`
  );

  console.log(results.join('\n'));
  console.log(`\n=== HASIL: ${pass} lulus, ${fail} gagal ===`);
  process.exit(fail === 0 ? 0 : 1);
})();
