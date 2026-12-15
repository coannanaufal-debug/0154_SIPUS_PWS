const { Op } = require('sequelize');
const { Reservation, Book, User, sequelize } = require('../models');
const AppError = require('../utils/AppError');
const { success, paginated } = require('../utils/response');
const { getPagination } = require('../utils/helpers');

/** Lama antrean berlaku setelah buku tersedia (hari) */
const RESERVATION_HOLD_DAYS = 2;

/** GET /api/reservations — daftar antrean */
async function getReservations(req, res, next) {
  try {
    const { status, book_id, user_id } = req.query;
    const { page, limit, offset } = getPagination(req.query);

    const where = {};

    if (req.user.role === 'siswa') {
      where.user_id = req.user.id;
    } else if (user_id) {
      where.user_id = user_id;
    }

    if (status) where.status = status;
    if (book_id) where.book_id = book_id;

    const { rows, count } = await Reservation.findAndCountAll({
      where,
      include: [
        { model: Book, as: 'book', attributes: ['id', 'title', 'stock_available'] },
        { model: User, as: 'member', attributes: ['id', 'name', 'nisn'] },
      ],
      order: [
        ['book_id', 'ASC'],
        ['queue_number', 'ASC'],
      ],
      limit,
      offset,
      distinct: true,
    });

    return paginated(
      res,
      rows,
      { total: count, page, limit, total_pages: Math.ceil(count / limit) || 0 },
      'Daftar antrean berhasil diambil'
    );
  } catch (error) {
    return next(error);
  }
}

/** GET /api/reservations/:id */
async function getReservationById(req, res, next) {
  try {
    const reservation = await Reservation.findByPk(req.params.id, {
      include: [
        { model: Book, as: 'book', attributes: ['id', 'title', 'stock_available'] },
        { model: User, as: 'member', attributes: ['id', 'name', 'nisn'] },
      ],
    });

    if (!reservation) throw new AppError('Data antrean tidak ditemukan', 404);

    if (req.user.role === 'siswa' && reservation.user_id !== req.user.id) {
      throw new AppError('Anda tidak berhak melihat antrean ini', 403);
    }

    return success(res, reservation, 'Detail antrean berhasil diambil');
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/reservations — masuk antrean saat buku sedang habis.
 * Nomor antrean dihitung dari jumlah antrean yang masih menunggu.
 */
async function createReservation(req, res, next) {
  const transaction = await sequelize.transaction();

  try {
    const { book_id } = req.body;
    const memberId = req.user.role === 'siswa' ? req.user.id : req.body.user_id || req.user.id;

    const book = await Book.findByPk(book_id, { transaction });
    if (!book) throw new AppError('Buku tidak ditemukan', 404);

    // Antrean hanya untuk buku yang stoknya habis
    if (book.stock_available > 0) {
      throw new AppError('Stok buku masih tersedia, silakan langsung meminjam', 400);
    }

    // Satu siswa hanya boleh punya satu antrean aktif per buku
    const active = await Reservation.findOne({
      where: { user_id: memberId, book_id, status: ['waiting', 'ready'] },
      transaction,
    });
    if (active) {
      throw new AppError(
        `Anda sudah ada di antrean buku ini dengan nomor ${active.queue_number}`,
        409
      );
    }

    const waitingCount = await Reservation.count({
      where: { book_id, status: 'waiting' },
      transaction,
    });

    const reservation = await Reservation.create(
      {
        user_id: memberId,
        book_id,
        queue_number: waitingCount + 1,
        status: 'waiting',
      },
      { transaction }
    );

    await transaction.commit();

    return success(
      res,
      reservation,
      `Berhasil masuk antrean. Nomor antrean Anda: ${reservation.queue_number}`,
      201
    );
  } catch (error) {
    await transaction.rollback();
    return next(error);
  }
}

/** PUT /api/reservations/:id — ubah status antrean (admin & petugas) */
async function updateReservation(req, res, next) {
  try {
    const reservation = await Reservation.findByPk(req.params.id);
    if (!reservation) throw new AppError('Data antrean tidak ditemukan', 404);

    const { status } = req.body;
    const allowed = ['waiting', 'ready', 'fulfilled', 'cancelled'];
    if (!allowed.includes(status)) {
      throw new AppError('Status antrean tidak valid', 422);
    }

    const update = { status };
    if (status === 'ready') {
      const expires = new Date();
      expires.setDate(expires.getDate() + RESERVATION_HOLD_DAYS);
      update.expires_at = expires;
    }

    await reservation.update(update);

    return success(res, reservation, 'Status antrean berhasil diperbarui');
  } catch (error) {
    return next(error);
  }
}

/** DELETE /api/reservations/:id — membatalkan antrean sendiri */
async function cancelReservation(req, res, next) {
  try {
    const reservation = await Reservation.findByPk(req.params.id);
    if (!reservation) throw new AppError('Data antrean tidak ditemukan', 404);

    if (req.user.role === 'siswa' && reservation.user_id !== req.user.id) {
      throw new AppError('Anda tidak berhak membatalkan antrean ini', 403);
    }

    if (reservation.status === 'fulfilled') {
      throw new AppError('Antrean ini sudah selesai dan tidak bisa dibatalkan', 409);
    }

    await reservation.update({ status: 'cancelled' });

    return success(res, reservation, 'Antrean berhasil dibatalkan');
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getReservations,
  getReservationById,
  createReservation,
  updateReservation,
  cancelReservation,
};
