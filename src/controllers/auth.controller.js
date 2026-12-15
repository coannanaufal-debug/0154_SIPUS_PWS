const { User } = require('../models');
const AppError = require('../utils/AppError');
const {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} = require('../utils/token');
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
 * Login: memeriksa email & password, lalu mengeluarkan
 * access token (singkat) dan refresh token (panjang).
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

    const payload = { id: user.id, role: user.role };
    const accessToken = signAccessToken(payload);
    const refreshToken = signRefreshToken(payload);

    await user.update({ refresh_token: refreshToken, last_login_at: new Date() });

    return success(
      res,
      {
        user,
        accessToken,
        refreshToken,
        expiresIn: process.env.JWT_EXPIRES_IN || '15m',
      },
      'Login berhasil'
    );
  } catch (error) {
    return next(error);
  }
}

/**
 * Minta access token baru memakai refresh token.
 * Refresh token lama ditukar dengan pasangan token baru (rotation),
 * sehingga token lama tidak dapat dipakai ulang.
 */
async function refresh(req, res, next) {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) throw new AppError('Refresh token wajib dikirim', 400);

    let decoded;
    try {
      decoded = verifyRefreshToken(refreshToken);
    } catch {
      throw new AppError('Refresh token tidak valid atau sudah kedaluwarsa', 401);
    }

    const user = await User.scope('withPassword').findOne({ where: { id: decoded.id } });
    if (!user) throw new AppError('Pengguna tidak ditemukan', 401);

    // Token harus sama dengan yang tersimpan — mencegah token lama dipakai lagi
    if (!user.refresh_token || user.refresh_token !== refreshToken) {
      throw new AppError('Refresh token sudah tidak berlaku, silakan login ulang', 401);
    }

    if (!user.is_active) throw new AppError('Akun Anda sedang dinonaktifkan', 403);

    const payload = { id: user.id, role: user.role };
    const newAccessToken = signAccessToken(payload);
    const newRefreshToken = signRefreshToken(payload);

    await user.update({ refresh_token: newRefreshToken });

    return success(
      res,
      { accessToken: newAccessToken, refreshToken: newRefreshToken },
      'Access token berhasil diperbarui'
    );
  } catch (error) {
    return next(error);
  }
}

/** Logout: hapus refresh token dari database supaya tidak bisa dipakai lagi. */
async function logout(req, res, next) {
  try {
    await User.update({ refresh_token: null }, { where: { id: req.user.id } });
    return success(res, null, 'Logout berhasil');
  } catch (error) {
    return next(error);
  }
}

/** Profil user yang sedang login. */
async function me(req, res, next) {
  try {
    const user = await User.findByPk(req.user.id);
    if (!user) throw new AppError('Pengguna tidak ditemukan', 404);
    return success(res, user, 'Data profil berhasil diambil');
  } catch (error) {
    return next(error);
  }
}

module.exports = { register, login, refresh, logout, me };
