const rateLimit = require('express-rate-limit');

/**
 * Pembatas jumlah request untuk mencegah penyalahgunaan
 * (misalnya percobaan login berulang untuk menebak password).
 */

// Batas umum: 100 request per 15 menit per alamat IP
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Terlalu banyak permintaan dari alamat ini. Coba lagi dalam 15 menit.',
  },
});

// Batas khusus login/register: 10 percobaan per 15 menit
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: {
    success: false,
    message: 'Terlalu banyak percobaan login. Coba lagi dalam 15 menit.',
  },
});

module.exports = { generalLimiter, authLimiter };
