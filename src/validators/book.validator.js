const { body } = require('express-validator');

const createBookRules = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Judul buku wajib diisi')
    .isLength({ max: 200 })
    .withMessage('Judul maksimal 200 karakter'),
  body('author_id').notEmpty().withMessage('Penulis wajib dipilih').isInt({ min: 1 }).withMessage('Penulis tidak valid'),
  body('category_id')
    .notEmpty()
    .withMessage('Kategori wajib dipilih')
    .isInt({ min: 1 })
    .withMessage('Kategori tidak valid'),
  body('isbn')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ min: 10, max: 20 })
    .withMessage('ISBN harus 10-20 karakter'),
  body('publish_year')
    .optional({ nullable: true, checkFalsy: true })
    .isInt({ min: 1000, max: new Date().getFullYear() + 1 })
    .withMessage('Tahun terbit tidak valid'),
  body('stock_total')
    .optional()
    .isInt({ min: 0, max: 999 })
    .withMessage('Jumlah stok harus 0-999'),
];

const updateBookRules = [
  body('title').optional().trim().isLength({ min: 1, max: 200 }).withMessage('Judul maksimal 200 karakter'),
  body('author_id').optional().isInt({ min: 1 }).withMessage('Penulis tidak valid'),
  body('category_id').optional().isInt({ min: 1 }).withMessage('Kategori tidak valid'),
  body('publish_year')
    .optional({ nullable: true, checkFalsy: true })
    .isInt({ min: 1000, max: new Date().getFullYear() + 1 })
    .withMessage('Tahun terbit tidak valid'),
  body('stock_total').optional().isInt({ min: 0, max: 999 }).withMessage('Jumlah stok harus 0-999'),
  body('is_active').optional().isBoolean().withMessage('Status aktif harus true atau false'),
];

module.exports = { createBookRules, updateBookRules };
