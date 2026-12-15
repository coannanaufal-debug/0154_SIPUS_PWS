const { body } = require('express-validator');

const createLoanRules = [
  body('book_id').notEmpty().withMessage('Buku wajib dipilih').isInt({ min: 1 }).withMessage('Buku tidak valid'),
  body('user_id').optional().isInt({ min: 1 }).withMessage('Siswa tidak valid'),
  body('notes').optional().trim().isLength({ max: 500 }).withMessage('Catatan maksimal 500 karakter'),
];

const updateLoanRules = [
  body('status')
    .optional()
    .isIn(['borrowed', 'returned', 'overdue', 'lost'])
    .withMessage('Status peminjaman tidak valid'),
  body('notes').optional().trim().isLength({ max: 500 }).withMessage('Catatan maksimal 500 karakter'),
];

const createFineRules = [
  body('loan_id').notEmpty().withMessage('Peminjaman wajib dipilih').isInt({ min: 1 }).withMessage('Peminjaman tidak valid'),
  body('days_late').optional().isInt({ min: 0 }).withMessage('Hari keterlambatan tidak valid'),
  body('amount').optional().isInt({ min: 0 }).withMessage('Nominal denda tidak valid'),
];

const payFineRules = [
  body('amount')
    .notEmpty()
    .withMessage('Jumlah pembayaran wajib diisi')
    .isInt({ min: 1 })
    .withMessage('Jumlah pembayaran minimal Rp1'),
];

const createReservationRules = [
  body('book_id').notEmpty().withMessage('Buku wajib dipilih').isInt({ min: 1 }).withMessage('Buku tidak valid'),
  body('user_id').optional().isInt({ min: 1 }).withMessage('Siswa tidak valid'),
];

const updateReservationRules = [
  body('status')
    .notEmpty()
    .withMessage('Status wajib diisi')
    .isIn(['waiting', 'ready', 'fulfilled', 'cancelled'])
    .withMessage('Status antrean tidak valid'),
];

const createReviewRules = [
  body('book_id').notEmpty().withMessage('Buku wajib dipilih').isInt({ min: 1 }).withMessage('Buku tidak valid'),
  body('rating')
    .notEmpty()
    .withMessage('Rating wajib diisi')
    .isInt({ min: 1, max: 5 })
    .withMessage('Rating harus antara 1 sampai 5'),
  body('comment').optional().trim().isLength({ max: 1000 }).withMessage('Ulasan maksimal 1000 karakter'),
];

const updateReviewRules = [
  body('rating').optional().isInt({ min: 1, max: 5 }).withMessage('Rating harus antara 1 sampai 5'),
  body('comment').optional().trim().isLength({ max: 1000 }).withMessage('Ulasan maksimal 1000 karakter'),
];

module.exports = {
  createLoanRules,
  updateLoanRules,
  createFineRules,
  payFineRules,
  createReservationRules,
  updateReservationRules,
  createReviewRules,
  updateReviewRules,
};
