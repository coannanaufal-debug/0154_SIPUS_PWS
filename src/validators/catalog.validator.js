const { body } = require('express-validator');

const createAuthorRules = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Nama penulis wajib diisi')
    .isLength({ min: 2, max: 120 })
    .withMessage('Nama penulis harus 2-120 karakter'),
  body('birth_year')
    .optional({ nullable: true, checkFalsy: true })
    .isInt({ min: 1000, max: 2100 })
    .withMessage('Tahun lahir tidak valid'),
];

const updateAuthorRules = [
  body('name').optional().trim().isLength({ min: 2, max: 120 }).withMessage('Nama penulis harus 2-120 karakter'),
  body('birth_year')
    .optional({ nullable: true, checkFalsy: true })
    .isInt({ min: 1000, max: 2100 })
    .withMessage('Tahun lahir tidak valid'),
];

const createCategoryRules = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Nama kategori wajib diisi')
    .isLength({ min: 2, max: 80 })
    .withMessage('Nama kategori harus 2-80 karakter'),
];

const updateCategoryRules = [
  body('name').optional().trim().isLength({ min: 2, max: 80 }).withMessage('Nama kategori harus 2-80 karakter'),
];

module.exports = { createAuthorRules, updateAuthorRules, createCategoryRules, updateCategoryRules };
