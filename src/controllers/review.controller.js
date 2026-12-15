const { Op, fn, col, literal } = require('sequelize');
const { Review, Book, User, Loan } = require('../models');
const AppError = require('../utils/AppError');
const { success, paginated } = require('../utils/response');
const { getPagination } = require('../utils/helpers');

/** GET /api/reviews?book_id=1 — daftar ulasan sebuah buku */
async function getReviews(req, res, next) {
  try {
    const { book_id, user_id, rating } = req.query;
    const { page, limit, offset } = getPagination(req.query);

    const where = {};
    if (book_id) where.book_id = book_id;
    if (user_id) where.user_id = user_id;
    if (rating) where.rating = rating;

    const { rows, count } = await Review.findAndCountAll({
      where,
      include: [
        { model: User, as: 'member', attributes: ['id', 'name'] },
        { model: Book, as: 'book', attributes: ['id', 'title'] },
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
      'Daftar ulasan berhasil diambil'
    );
  } catch (error) {
    return next(error);
  }
}

/** GET /api/reviews/:id */
async function getReviewById(req, res, next) {
  try {
    const review = await Review.findByPk(req.params.id, {
      include: [
        { model: User, as: 'member', attributes: ['id', 'name'] },
        { model: Book, as: 'book', attributes: ['id', 'title'] },
      ],
    });

    if (!review) throw new AppError('Ulasan tidak ditemukan', 404);

    return success(res, review, 'Detail ulasan berhasil diambil');
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/reviews/summary/:bookId
 * Rata-rata rating buku beserta sebaran jumlah per bintang.
 */
async function getRatingSummary(req, res, next) {
  try {
    const book = await Book.findByPk(req.params.bookId, { attributes: ['id', 'title'] });
    if (!book) throw new AppError('Buku tidak ditemukan', 404);

    const summary = await Review.findOne({
      where: { book_id: book.id },
      attributes: [
        [fn('COUNT', col('id')), 'total_reviews'],
        [fn('ROUND', literal('AVG(rating)::numeric'), 2), 'average_rating'],
        [literal('COUNT(*) FILTER (WHERE rating = 5)'), 'star_5'],
        [literal('COUNT(*) FILTER (WHERE rating = 4)'), 'star_4'],
        [literal('COUNT(*) FILTER (WHERE rating = 3)'), 'star_3'],
        [literal('COUNT(*) FILTER (WHERE rating = 2)'), 'star_2'],
        [literal('COUNT(*) FILTER (WHERE rating = 1)'), 'star_1'],
      ],
      raw: true,
    });

    return success(
      res,
      {
        book,
        total_reviews: Number(summary?.total_reviews || 0),
        average_rating: Number(summary?.average_rating || 0),
        distribution: {
          5: Number(summary?.star_5 || 0),
          4: Number(summary?.star_4 || 0),
          3: Number(summary?.star_3 || 0),
          2: Number(summary?.star_2 || 0),
          1: Number(summary?.star_1 || 0),
        },
      },
      'Ringkasan rating berhasil diambil'
    );
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/reviews — menulis ulasan.
 * Syarat: siswa sudah pernah meminjam buku tersebut.
 */
async function createReview(req, res, next) {
  try {
    const { book_id, rating, comment } = req.body;

    const book = await Book.findByPk(book_id);
    if (!book) throw new AppError('Buku tidak ditemukan', 404);

    // Ulasan hanya boleh dari pembaca yang pernah meminjam buku ini
    const hasBorrowed = await Loan.findOne({
      where: { user_id: req.user.id, book_id },
    });
    if (!hasBorrowed) {
      throw new AppError('Anda hanya bisa mengulas buku yang pernah Anda pinjam', 403);
    }

    const existing = await Review.findOne({ where: { user_id: req.user.id, book_id } });
    if (existing) {
      throw new AppError('Anda sudah memberi ulasan untuk buku ini', 409);
    }

    const review = await Review.create({
      user_id: req.user.id,
      book_id,
      rating,
      comment: comment || null,
    });

    return success(res, review, 'Ulasan berhasil ditambahkan', 201);
  } catch (error) {
    return next(error);
  }
}

/** PUT /api/reviews/:id — hanya pemilik ulasan */
async function updateReview(req, res, next) {
  try {
    const review = await Review.findByPk(req.params.id);
    if (!review) throw new AppError('Ulasan tidak ditemukan', 404);

    if (review.user_id !== req.user.id && req.user.role !== 'admin') {
      throw new AppError('Anda hanya bisa mengubah ulasan Anda sendiri', 403);
    }

    const { rating, comment } = req.body;

    await review.update({
      rating: rating ?? review.rating,
      comment: comment ?? review.comment,
    });

    return success(res, review, 'Ulasan berhasil diperbarui');
  } catch (error) {
    return next(error);
  }
}

/** DELETE /api/reviews/:id — pemilik ulasan atau admin */
async function deleteReview(req, res, next) {
  try {
    const review = await Review.findByPk(req.params.id);
    if (!review) throw new AppError('Ulasan tidak ditemukan', 404);

    if (review.user_id !== req.user.id && req.user.role !== 'admin') {
      throw new AppError('Anda hanya bisa menghapus ulasan Anda sendiri', 403);
    }

    await review.destroy();
    return success(res, null, 'Ulasan berhasil dihapus');
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getReviews,
  getReviewById,
  getRatingSummary,
  createReview,
  updateReview,
  deleteReview,
};
