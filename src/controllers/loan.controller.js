const { Op } = require('sequelize');
const { Loan, Book, User, Fine, sequelize } = require('../models');
const AppError = require('../utils/AppError');
const { success, paginated } = require('../utils/response');
const { getPagination } = require('../utils/helpers');

/** Batas jumlah buku yang boleh dipinjam bersamaan oleh satu siswa */
const MAX_ACTIVE_LOANS = 3;

/**
 * GET /api/loans
 * Daftar peminjaman. Siswa hanya melihat miliknya sendiri,
 * admin/petugas melihat semua.
 */
async function getLoans(req, res, next) {
  try {
    const { status, user_id, book_id, overdue } = req.query;
    const { page, limit, offset } = getPagination(req.query);

    const where = {};

    // Siswa hanya boleh melihat peminjamannya sendiri
    if (req.user.role === 'siswa') {
      where.user_id = req.user.id;
    } else if (user_id) {
      where.user_id = user_id;
    }

    if (status) where.status = status;
    if (book_id) where.book_id = book_id;

    if (overdue === 'true') {
      where.status = { [Op.in]: ['borrowed', 'overdue'] };
      where.due_date = { [Op.lt]: new Date().toISOString().slice(0, 10) };
    }

    const { rows, count } = await Loan.findAndCountAll({
      where,
      include: [
        { model: Book, as: 'book', attributes: ['id', 'title', 'isbn', 'cover_path'] },
        { model: User, as: 'member', attributes: ['id', 'name', 'email', 'nisn'] },
        { model: User, as: 'officer', attributes: ['id', 'name'] },
      ],
      order: [['created_at', 'DESC']],
      limit,
      offset,
      distinct: true,
    });

    return paginated(
      res,
      rows,
      { total: count, page, limit, total_pages: Math.ceil(count / limit) || 0 },
      'Daftar peminjaman berhasil diambil'
    );
  } catch (error) {
    return next(error);
  }
}

/** GET /api/loans/:id — detail satu peminjaman */
async function getLoanById(req, res, next) {
  try {
    const loan = await Loan.findByPk(req.params.id, {
      include: [
        { model: Book, as: 'book' },
        { model: User, as: 'member', attributes: ['id', 'name', 'email', 'nisn'] },
        { model: User, as: 'officer', attributes: ['id', 'name'] },
        { model: Fine, as: 'fine' },
      ],
    });

    if (!loan) throw new AppError('Data peminjaman tidak ditemukan', 404);

    // Siswa tidak boleh membuka peminjaman milik orang lain
    if (req.user.role === 'siswa' && loan.user_id !== req.user.id) {
      throw new AppError('Anda tidak berhak melihat data peminjaman ini', 403);
    }

    return success(
      res,
      { ...loan.toJSON(), is_overdue: loan.isOverdue, overdue_days: loan.overdueDays },
      'Detail peminjaman berhasil diambil'
    );
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/loans — meminjam buku.
 * Prosesnya dalam satu transaksi database supaya stok dan data peminjaman
 * selalu konsisten (tidak ada stok berkurang tapi peminjaman gagal tercatat).
 */
async function createLoan(req, res, next) {
  const transaction = await sequelize.transaction();

  try {
    const { book_id, user_id, notes } = req.body;

    // Siswa meminjam untuk dirinya sendiri; petugas bisa memilih siswa lain
    const memberId = req.user.role === 'siswa' ? req.user.id : user_id || req.user.id;

    const member = await User.findByPk(memberId, { transaction });
    if (!member) throw new AppError('Data siswa tidak ditemukan', 404);
    if (!member.is_active) throw new AppError('Akun siswa ini sedang dinonaktifkan', 403);

    // Buku dikunci selama transaksi agar dua peminjaman bersamaan tidak
    // membuat stok menjadi minus
    const book = await Book.findByPk(book_id, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!book) throw new AppError('Buku tidak ditemukan', 404);
    if (!book.is_active) throw new AppError('Buku ini sedang tidak dipinjamkan', 400);
    if (book.stock_available < 1) {
      throw new AppError('Stok buku ini sedang habis. Silakan buat antrean peminjaman.', 409);
    }

    // Cek apakah siswa masih punya pinjaman aktif untuk buku yang sama
    const sameActive = await Loan.findOne({
      where: { user_id: memberId, book_id, status: ['borrowed', 'overdue'] },
      transaction,
    });
    if (sameActive) {
      throw new AppError('Buku ini masih dipinjam oleh siswa tersebut', 409);
    }

    // Cek batas jumlah pinjaman aktif
    const activeLoans = await Loan.count({
      where: { user_id: memberId, status: ['borrowed', 'overdue'] },
      transaction,
    });
    if (activeLoans >= MAX_ACTIVE_LOANS) {
      throw new AppError(
        `Siswa sudah meminjam ${activeLoans} buku. Maksimal ${MAX_ACTIVE_LOANS} buku sekaligus.`,
        409
      );
    }

    // Cek tunggakan denda yang belum dibayar
    const unpaidFine = await Fine.findOne({
      where: { user_id: memberId, status: ['unpaid', 'partial'] },
      transaction,
    });
    if (unpaidFine) {
      throw new AppError('Masih ada denda yang belum dibayar. Selesaikan dulu sebelum meminjam.', 403);
    }

    const loanDate = new Date();
    const dueDate = new Date(loanDate);
    dueDate.setDate(dueDate.getDate() + Loan.LOAN_DAYS);

    const loan = await Loan.create(
      {
        user_id: memberId,
        book_id: book.id,
        officer_id: req.user.role === 'siswa' ? null : req.user.id,
        loan_date: loanDate.toISOString().slice(0, 10),
        due_date: dueDate.toISOString().slice(0, 10),
        status: 'borrowed',
        notes: notes || null,
      },
      { transaction }
    );

    // Kurangi stok yang tersedia
    await book.decrement('stock_available', { by: 1, transaction });

    await transaction.commit();

    const result = await Loan.findByPk(loan.id, {
      include: [
        { model: Book, as: 'book', attributes: ['id', 'title'] },
        { model: User, as: 'member', attributes: ['id', 'name', 'nisn'] },
      ],
    });

    return success(
      res,
      result,
      `Peminjaman berhasil. Buku harus dikembalikan paling lambat ${loan.due_date}.`,
      201
    );
  } catch (error) {
    await transaction.rollback();
    return next(error);
  }
}

/**
 * PUT /api/loans/:id/return — mengembalikan buku.
 * Stok dikembalikan, dan kalau terlambat otomatis dibuatkan denda.
 */
async function returnLoan(req, res, next) {
  const transaction = await sequelize.transaction();

  try {
    const loan = await Loan.findByPk(req.params.id, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!loan) throw new AppError('Data peminjaman tidak ditemukan', 404);
    if (loan.status === 'returned') {
      throw new AppError('Buku ini sudah dikembalikan sebelumnya', 409);
    }

    // Siswa hanya boleh mengembalikan pinjamannya sendiri
    if (req.user.role === 'siswa' && loan.user_id !== req.user.id) {
      throw new AppError('Anda tidak berhak mengembalikan peminjaman ini', 403);
    }

    const returnDate = new Date();
    const dueDate = new Date(loan.due_date);
    // Hitung selisih hari berdasarkan tanggal saja (tanpa jam) supaya hasilnya
    // tidak terpengaruh zona waktu server.
    const toDateOnly = (d) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
    const diffDays = Math.floor((toDateOnly(returnDate) - toDateOnly(dueDate)) / (1000 * 60 * 60 * 24));
    const daysLate = diffDays > 0 ? diffDays : 0;

    await loan.update(
      {
        return_date: returnDate.toISOString().slice(0, 10),
        status: 'returned',
      },
      { transaction }
    );

    // Kembalikan stok
    await Book.increment('stock_available', { by: 1, where: { id: loan.book_id }, transaction });

    // Buat denda bila terlambat
    let fine = null;
    if (daysLate > 0) {
      const amount = daysLate * Loan.FINE_PER_DAY;
      fine = await Fine.create(
        {
          loan_id: loan.id,
          user_id: loan.user_id,
          days_late: daysLate,
          amount,
          paid_amount: 0,
          status: 'unpaid',
        },
        { transaction }
      );
    }

    await transaction.commit();

    const message =
      daysLate > 0
        ? `Buku dikembalikan terlambat ${daysLate} hari. Denda Rp${daysLate * Loan.FINE_PER_DAY} dibuat.`
        : 'Buku berhasil dikembalikan tepat waktu. Terima kasih!';

    return success(res, { loan, fine }, message);
  } catch (error) {
    await transaction.rollback();
    return next(error);
  }
}

/** PUT /api/loans/:id — mengubah catatan / menandai buku hilang (admin & petugas) */
async function updateLoan(req, res, next) {
  try {
    const loan = await Loan.findByPk(req.params.id);
    if (!loan) throw new AppError('Data peminjaman tidak ditemukan', 404);

    const { notes, status } = req.body;

    const allowedStatus = ['borrowed', 'returned', 'overdue', 'lost'];
    if (status && !allowedStatus.includes(status)) {
      throw new AppError('Status peminjaman tidak valid', 422);
    }

    // Kalau ditandai hilang, stok total dikurangi karena buku tidak kembali
    if (status === 'lost' && loan.status !== 'lost') {
      await Book.decrement('stock_total', { by: 1, where: { id: loan.book_id } });
    }

    await loan.update({ notes: notes ?? loan.notes, status: status ?? loan.status });

    return success(res, loan, 'Data peminjaman berhasil diperbarui');
  } catch (error) {
    return next(error);
  }
}

/** DELETE /api/loans/:id — hanya admin, untuk menghapus riwayat yang salah input */
async function deleteLoan(req, res, next) {
  try {
    const loan = await Loan.findByPk(req.params.id);
    if (!loan) throw new AppError('Data peminjaman tidak ditemukan', 404);

    if (loan.status === 'borrowed' || loan.status === 'overdue') {
      throw new AppError('Peminjaman yang masih aktif tidak boleh dihapus', 409);
    }

    await loan.destroy();
    return success(res, null, 'Riwayat peminjaman berhasil dihapus');
  } catch (error) {
    return next(error);
  }
}

module.exports = { getLoans, getLoanById, createLoan, returnLoan, updateLoan, deleteLoan };
