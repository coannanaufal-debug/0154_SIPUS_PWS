const AppError = require('../utils/AppError');

/**
 * Menangkap semua error yang dilempar dari controller/middleware
 * lalu mengirim response JSON yang rapi dan konsisten.
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Terjadi kesalahan pada server';
  let details = err.details || null;

  // --- Error validasi Sequelize ---
  if (err.name === 'SequelizeValidationError') {
    statusCode = 422;
    message = 'Data yang dikirim tidak valid';
    details = err.errors.map((e) => ({ field: e.path, message: e.message }));
  }

  // --- Error keunikan data (duplikat) ---
  if (err.name === 'SequelizeUniqueConstraintError') {
    statusCode = 409;
    message = 'Data sudah ada, tidak boleh duplikat';
    details = err.errors.map((e) => ({ field: e.path, message: e.message }));
  }

  // --- Error relasi / foreign key ---
  if (err.name === 'SequelizeForeignKeyConstraintError') {
    statusCode = 409;
    message = 'Data ini masih dipakai data lain, jadi tidak bisa diubah atau dihapus';
    details = [{ field: err.fields, message: err.message }];
  }

  // --- Error koneksi database ---
  if (err.name === 'SequelizeConnectionError' || err.name === 'SequelizeConnectionRefusedError') {
    statusCode = 503;
    message = 'Database sedang tidak dapat dihubungi';
  }

  // --- Error dari Multer (upload file) ---
  if (err.code === 'LIMIT_FILE_SIZE') {
    statusCode = 413;
    message = 'Ukuran file terlalu besar';
  }
  if (err.code === 'LIMIT_UNEXPECTED_FILE') {
    statusCode = 400;
    message = 'Field upload file tidak sesuai';
  }

  // --- JSON rusak ---
  if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Format JSON pada request tidak valid';
  }

  // Log error server (5xx) untuk investigasi
  if (statusCode >= 500) {
    console.error('[error]', err);
  }

  const body = {
    success: false,
    message,
    ...(details ? { details } : {}),
  };

  // Tampilkan stack trace hanya saat pengembangan
  if (process.env.NODE_ENV === 'development' && statusCode >= 500) {
    body.stack = err.stack;
  }

  return res.status(statusCode).json(body);
}

/** Endpoint yang tidak terdaftar. */
function notFoundHandler(req, res) {
  return res.status(404).json({
    success: false,
    message: `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan`,
  });
}

module.exports = { errorHandler, notFoundHandler, AppError };
