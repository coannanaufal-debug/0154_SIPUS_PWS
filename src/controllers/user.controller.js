const { Op } = require('sequelize');
const { User, Loan, Fine } = require('../models');
const AppError = require('../utils/AppError');
const { success, paginated } = require('../utils/response');
const { getPagination } = require('../utils/helpers');

/**
 * GET /api/users — daftar pengguna (khusus admin).
 * Mendukung pencarian nama/email/NISN dan filter role.
 */
async function getUsers(req, res, next) {
  try {
    const { search, role, is_active } = req.query;
    const { page, limit, offset } = getPagination(req.query);

    const where = {};

    if (search) {
      where[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { email: { [Op.iLike]: `%${search}%` } },
        { nisn: { [Op.iLike]: `%${search}%` } },
      ];
    }
    if (role) where.role = role;
    if (is_active !== undefined) where.is_active = is_active === 'true';

    const { rows, count } = await User.findAndCountAll({
      where,
      attributes: { exclude: ['password', 'refresh_token'] },
      order: [['created_at', 'DESC']],
      limit,
      offset,
    });

    return paginated(
      res,
      rows,
      { total: count, page, limit, total_pages: Math.ceil(count / limit) || 0 },
      'Daftar pengguna berhasil diambil'
    );
  } catch (error) {
    return next(error);
  }
}

/** GET /api/users/:id — detail pengguna + ringkasan aktivitas */
async function getUserById(req, res, next) {
  try {
    const user = await User.findByPk(req.params.id, {
      attributes: { exclude: ['password', 'refresh_token'] },
    });

    if (!user) throw new AppError('Pengguna tidak ditemukan', 404);

    const [totalLoans, activeLoans, unpaidFines] = await Promise.all([
      Loan.count({ where: { user_id: user.id } }),
      Loan.count({ where: { user_id: user.id, status: ['borrowed', 'overdue'] } }),
      Fine.findAll({
        where: { user_id: user.id, status: ['unpaid', 'partial'] },
        attributes: ['amount', 'paid_amount'],
      }),
    ]);

    const totalUnpaid = unpaidFines.reduce((sum, f) => sum + (f.amount - f.paid_amount), 0);

    return success(
      res,
      {
        ...user.toJSON(),
        statistics: {
          total_loans: totalLoans,
          active_loans: activeLoans,
          unpaid_fine_amount: totalUnpaid,
        },
      },
      'Detail pengguna berhasil diambil'
    );
  } catch (error) {
    return next(error);
  }
}

/** POST /api/users — admin membuat akun petugas/admin baru */
async function createUser(req, res, next) {
  try {
    const { name, email, password, role, nisn, phone } = req.body;

    const existing = await User.findOne({ where: { email } });
    if (existing) throw new AppError('Email sudah terdaftar', 409);

    const user = await User.create({
      name,
      email,
      password,
      role: role || 'siswa',
      nisn: nisn || null,
      phone: phone || null,
    });

    return success(res, user, 'Pengguna berhasil dibuat', 201);
  } catch (error) {
    return next(error);
  }
}

/** PUT /api/users/:id — admin mengubah data pengguna */
async function updateUser(req, res, next) {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) throw new AppError('Pengguna tidak ditemukan', 404);

    const { name, email, role, nisn, phone, is_active, password } = req.body;

    if (email && email !== user.email) {
      const existing = await User.findOne({ where: { email } });
      if (existing) throw new AppError('Email sudah terdaftar', 409);
    }

    // Admin tidak boleh menurunkan role dirinya sendiri agar tidak terkunci
    if (role && user.id === req.user.id && role !== 'admin') {
      throw new AppError('Anda tidak bisa mengubah role akun Anda sendiri', 400);
    }

    const updateData = {
      name: name ?? user.name,
      email: email ?? user.email,
      role: role ?? user.role,
      nisn: nisn ?? user.nisn,
      phone: phone ?? user.phone,
      is_active: is_active ?? user.is_active,
    };

    if (password) updateData.password = password;

    await user.update(updateData);

    return success(res, user, 'Data pengguna berhasil diperbarui');
  } catch (error) {
    return next(error);
  }
}

/**
 * DELETE /api/users/:id — admin menonaktifkan akun (soft delete).
 * Data tidak dihapus permanen supaya riwayat peminjaman tetap utuh.
 */
async function deactivateUser(req, res, next) {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) throw new AppError('Pengguna tidak ditemukan', 404);

    if (user.id === req.user.id) {
      throw new AppError('Anda tidak bisa menonaktifkan akun Anda sendiri', 400);
    }

    const activeLoan = await Loan.count({
      where: { user_id: user.id, status: ['borrowed', 'overdue'] },
    });
    if (activeLoan > 0) {
      throw new AppError('Pengguna masih punya peminjaman aktif, tidak bisa dinonaktifkan', 409);
    }

    await user.update({ is_active: false, refresh_token: null });

    return success(res, null, 'Akun pengguna berhasil dinonaktifkan');
  } catch (error) {
    return next(error);
  }
}

/** PUT /api/users/:id/activate — mengaktifkan kembali akun */
async function activateUser(req, res, next) {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) throw new AppError('Pengguna tidak ditemukan', 404);

    await user.update({ is_active: true });

    return success(res, user, 'Akun pengguna berhasil diaktifkan kembali');
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getUsers,
  getUserById,
  createUser,
  updateUser,
  deactivateUser,
  activateUser,
};
