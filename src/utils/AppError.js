/**
 * AppError: error yang kita lempar sendiri dengan status code & pesan jelas.
 * Contoh: throw new AppError('Buku tidak ditemukan', 404)
 */
class AppError extends Error {
  constructor(message, statusCode = 500, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = AppError;
