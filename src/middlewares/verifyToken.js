const AppError = require('../utils/AppError');
const { verifyAccessToken, extractBearerToken } = require('../utils/token');
const { User } = require('../models');

/**
 * Middleware verifyToken
 * Memastikan request membawa access token yang valid, lalu
 * menempelkan data user ke req.user agar bisa dipakai controller berikutnya.
 */
async function verifyToken(req, res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      throw new AppError('Token tidak ditemukan. Silakan login terlebih dahulu.', 401);
    }

    let decoded;
    try {
      decoded = verifyAccessToken(token);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        throw new AppError('Token sudah kedaluwarsa, silakan refresh token', 401);
      }
      throw new AppError('Token tidak valid', 401);
    }

    const user = await User.findByPk(decoded.id);
    if (!user) throw new AppError('Pengguna tidak ditemukan', 401);
    if (!user.is_active) throw new AppError('Akun Anda sedang dinonaktifkan', 403);

    req.user = { id: user.id, role: user.role, name: user.name, email: user.email };
    next();
  } catch (error) {
    next(error);
  }
}

module.exports = verifyToken;
