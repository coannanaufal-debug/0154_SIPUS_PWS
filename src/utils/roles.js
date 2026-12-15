/**
 * Daftar role dan hak aksesnya. Dipakai sebagai acuan tunggal
 * supaya aturan akses mudah dibaca dan diubah.
 *
 * admin   : seluruh fitur, termasuk mengelola akun pengguna
 * petugas : mengelola buku, penulis, kategori, peminjaman, dan denda
 * siswa   : melihat katalog, meminjam, mengembalikan, menulis ulasan
 */
const ROLES = {
  ADMIN: 'admin',
  OFFICER: 'petugas',
  STUDENT: 'siswa',
};

const PERMISSIONS = {
  manageUsers: [ROLES.ADMIN],
  manageCatalog: [ROLES.ADMIN, ROLES.OFFICER], // buku, penulis, kategori
  manageLoans: [ROLES.ADMIN, ROLES.OFFICER], // peminjaman & pengembalian
  manageFines: [ROLES.ADMIN, ROLES.OFFICER],
  borrowBook: [ROLES.ADMIN, ROLES.OFFICER, ROLES.STUDENT],
  writeReview: [ROLES.ADMIN, ROLES.OFFICER, ROLES.STUDENT],
};

module.exports = { ROLES, PERMISSIONS };
