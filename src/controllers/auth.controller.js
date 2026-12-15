const { User } = require('../models');
const AppError = require('../utils/AppError');
const { signAccessToken } = require('../utils/token');
const { success } = require('../utils/response');

/**
 * Register: membuat akun baru.
 * Register publik hanya boleh membuat akun siswa — akun admin/petugas
 * hanya bisa dibuat oleh admin lewat endpoint manajemen user.
 */
async function register(req, res, next) {
  try {
    const { name, email, password, nisn, phone } = req.body;

    const existing = await User.findOne({ where: { email } });
    if (existing) {
      throw new AppError('Email sudah terdaftar, silakan gunakan email lain', 409);
    }

    const user = await User.create({
      name,
      email,
      password,
      nisn: nisn || null,
      phone: phone || null,
      role: 'siswa',
    });

    const accessToken = signAccessToken({ id: user.id, role: user.role });

    return success(
      res,
      { user, accessToken },
      'Registrasi berhasil. Silakan login untuk melanjutkan.',
      201
    );
  } catch (error) {
    return next(error);
  }
}

/**
 * Login: memeriksa email & password, lalu mengeluarkan access token.
 */
async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    const user = await User.scope('withPassword').findOne({ where: { email } });
    if (!user) {
      throw new AppError('Email atau password salah', 401);
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      throw new AppError('Email atau password salah', 401);
    }

    if (!user.is_active) {
      throw new AppError('Akun Anda sedang dinonaktifkan. Hubungi petugas perpustakaan.', 403);
    }

    const accessToken = signAccessToken({ id: user.id, role: user.role });
    await user.update({ last_login_at: new Date() });

    return success(
      res,
      {
        user,
        accessToken,
        expiresIn: process.env.JWT_EXPIRES_IN || '15m',
      },
      'Login berhasil'
    );
  } catch (error) {
    return next(error);
  }
}

module.exports = { register, login };
