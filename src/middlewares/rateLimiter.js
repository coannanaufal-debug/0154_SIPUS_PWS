const rateLimit = require('express-rate-limit');

/**
 * Pembatas jumlah request untuk mencegah penyalahgunaan
 * (misalnya percobaan login berulang untuk menebak password).
 *
 * Saat NODE_ENV=test, pembatas dimatikan supaya pengujian otomatis
 * tidak terhalang batas percobaan.
 */
const isTest = process.env.NODE_ENV === 'test';

const passThrough = (req, res, next) => next();

// Batas umum: 100 request per 15 menit per alamat IP
const generalLimiter = isTest
  ? passThrough
  : rateLimit({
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
const authLimiter = isTest
  ? passThrough
  : rateLimit({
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

// Batas khusus SIPUS Bot: 15 pertanyaan per 15 menit
// Supaya kuota layanan AI tidak cepat habis karena dipakai berlebihan.
const chatLimiter = isTest
  ? passThrough
  : rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 15,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      message: 'Terlalu banyak bertanya ke SIPUS Bot. Coba lagi dalam 15 menit.',
    },
  });

module.exports = { generalLimiter, authLimiter, chatLimiter };
