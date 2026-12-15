const jwt = require('jsonwebtoken');
const crypto = require('crypto');

/**
 * Kumpulan fungsi untuk membuat dan memeriksa token.
 *
 * Access token  : masa berlaku singkat (15 menit), dipakai di setiap request
 * Refresh token : masa berlaku panjang (7 hari), hanya untuk minta access token baru
 *
 * Setiap token diberi penanda unik (jti) supaya dua token yang dibuat pada
 * detik yang sama tetap berbeda. Ini penting agar refresh token lama benar-benar
 * tidak bisa dipakai ulang setelah dirotasi.
 */
function signAccessToken(payload) {
  return jwt.sign({ ...payload, jti: crypto.randomUUID() }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '15m',
  });
}

function signRefreshToken(payload) {
  return jwt.sign({ ...payload, jti: crypto.randomUUID() }, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  });
}

function verifyAccessToken(token) {
  return jwt.verify(token, process.env.JWT_SECRET);
}

function verifyRefreshToken(token) {
  return jwt.verify(token, process.env.JWT_REFRESH_SECRET);
}

/** Ambil token dari header "Authorization: Bearer <token>" */
function extractBearerToken(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  return header.slice(7).trim() || null;
}

module.exports = {
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  extractBearerToken,
};
