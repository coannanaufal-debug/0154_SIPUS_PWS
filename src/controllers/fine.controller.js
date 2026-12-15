const { Op } = require('sequelize');
const { Fine, Loan, User, Book, sequelize } = require('../models');
const AppError = require('../utils/AppError');
const { success, paginated } = require('../utils/response');
const { getPagination } = require('../utils/helpers');

/**
 * GET /api/fines
 * Daftar denda. Siswa hanya melihat dendanya sendiri.
 */
async function getFines(req, res, next) {
  try {
    const { status, user_id, loan_id } = req.query;
    const { page, limit, offset } = getPagination(req.query);

    const where = {};

    if (req.user.role === 'siswa') {
      where.user_id = req.user.id;
    } else if (user_id) {
      where.user_id = user_id;
    }

    if (status) where.status = status;
    if (loan_id) where.loan_id = loan_id;

    const { rows, count } = await Fine.findAndCountAll({
      where,
      include: [
        {
          model: Loan,
          as: 'loan',
          attributes: ['id', 'loan_date', 'due_date', 'return_date', 'status'],
          include: [{ model: Book, as: 'book', attributes: ['id', 'title'] }],
        },
        { model: User, as: 'member', attributes: ['id', 'name', 'nisn', 'email'] },
      ],
      order: [['created_at', 'DESC']],
      limit,
      offset,
      distinct: true,
    });

    const data = rows.map((fine) => ({
      ...fine.toJSON(),
      remaining: fine.remainingAmount,
    }));

    return paginated(
      res,
      data,
      { total: count, page, limit, total_pages: Math.ceil(count / limit) || 0 },
      'Daftar denda berhasil diambil'
    );
  } catch (error) {
    return next(error);
  }
}

/** GET /api/fines/:id */
async function getFineById(req, res, next) {
  try {
    const fine = await Fine.findByPk(req.params.id, {
      include: [
        { model: Loan, as: 'loan', include: [{ model: Book, as: 'book', attributes: ['id', 'title'] }] },
        { model: User, as: 'member', attributes: ['id', 'name', 'nisn'] },
      ],
    });

    if (!fine) throw new AppError('Data denda tidak ditemukan', 404);

    if (req.user.role === 'siswa' && fine.user_id !== req.user.id) {
      throw new AppError('Anda tidak berhak melihat denda ini', 403);
    }

    return success(res, { ...fine.toJSON(), remaining: fine.remainingAmount }, 'Detail denda berhasil diambil');
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/fines — membuat denda manual (admin & petugas).
 * Berguna untuk kasus khusus, misalnya buku rusak.
 */
async function createFine(req, res, next) {
  try {
    const { loan_id, days_late, amount } = req.body;

    const loan = await Loan.findByPk(loan_id);
    if (!loan) throw new AppError('Data peminjaman tidak ditemukan', 404);

    const existing = await Fine.findOne({ where: { loan_id } });
    if (existing) throw new AppError('Peminjaman ini sudah punya denda', 409);

    const finalAmount = amount ?? (Number(days_late || 0) * Loan.FINE_PER_DAY);

    const fine = await Fine.create({
      loan_id,
      user_id: loan.user_id,
      days_late: Number(days_late || 0),
      amount: finalAmount,
      paid_amount: 0,
      status: 'unpaid',
    });

    return success(res, fine, 'Denda berhasil dibuat', 201);
  } catch (error) {
    return next(error);
  }
}

/** PUT /api/fines/:id — mengubah nominal denda (admin & petugas) */
async function updateFine(req, res, next) {
  try {
    const fine = await Fine.findByPk(req.params.id);
    if (!fine) throw new AppError('Data denda tidak ditemukan', 404);

    const { days_late, amount } = req.body;

    if (amount !== undefined && Number(amount) < fine.paid_amount) {
      throw new AppError('Nominal denda tidak boleh lebih kecil dari yang sudah dibayar', 422);
    }

    await fine.update({
      days_late: days_late ?? fine.days_late,
      amount: amount ?? fine.amount,
    });

    return success(res, fine, 'Data denda berhasil diperbarui');
  } catch (error) {
    return next(error);
  }
}

/**
 * PUT /api/fines/:id/pay — membayar denda.
 * Bisa dibayar sebagian (partial) atau lunas.
 */
async function payFine(req, res, next) {
  const transaction = await sequelize.transaction();

  try {
    const fine = await Fine.findByPk(req.params.id, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!fine) throw new AppError('Data denda tidak ditemukan', 404);

    if (req.user.role === 'siswa' && fine.user_id !== req.user.id) {
      throw new AppError('Anda tidak berhak membayar denda ini', 403);
    }

    if (fine.status === 'paid') throw new AppError('Denda ini sudah lunas', 409);

    const { amount } = req.body;
    const payAmount = Number.parseInt(amount, 10);

    if (!payAmount || payAmount <= 0) {
      throw new AppError('Jumlah pembayaran harus lebih dari 0', 422);
    }

    const remaining = fine.remainingAmount;
    if (payAmount > remaining) {
      throw new AppError(`Jumlah pembayaran melebihi sisa denda (Rp${remaining})`, 422);
    }

    const newPaid = fine.paid_amount + payAmount;
    const isPaidOff = newPaid >= fine.amount;

    await fine.update(
      {
        paid_amount: newPaid,
        status: isPaidOff ? 'paid' : 'partial',
        paid_at: isPaidOff ? new Date() : fine.paid_at,
      },
      { transaction }
    );

    await transaction.commit();

    return success(
      res,
      { ...fine.toJSON(), remaining: fine.remainingAmount },
      isPaidOff
        ? 'Denda sudah lunas. Terima kasih!'
        : `Pembayaran diterima. Sisa denda Rp${fine.remainingAmount}.`
    );
  } catch (error) {
    await transaction.rollback();
    return next(error);
  }
}

/** DELETE /api/fines/:id — hanya admin, untuk koreksi data */
async function deleteFine(req, res, next) {
  try {
    const fine = await Fine.findByPk(req.params.id);
    if (!fine) throw new AppError('Data denda tidak ditemukan', 404);

    await fine.destroy();
    return success(res, null, 'Data denda berhasil dihapus');
  } catch (error) {
    return next(error);
  }
}

module.exports = { getFines, getFineById, createFine, updateFine, payFine, deleteFine };
