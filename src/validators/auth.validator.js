const { body } = require('express-validator');

const registerRules = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Nama wajib diisi')
    .isLength({ min: 3, max: 100 })
    .withMessage('Nama harus 3-100 karakter'),
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email wajib diisi')
    .isEmail()
    .withMessage('Format email tidak valid')
    .normalizeEmail(),
  body('password')
    .notEmpty()
    .withMessage('Password wajib diisi')
    .isLength({ min: 8 })
    .withMessage('Password minimal 8 karakter')
    .matches(/[A-Za-z]/)
    .withMessage('Password harus mengandung huruf')
    .matches(/[0-9]/)
    .withMessage('Password harus mengandung angka'),
  body('nisn')
    .optional({ nullable: true })
    .trim()
    .isLength({ min: 10, max: 10 })
    .withMessage('NISN harus 10 digit')
    .isNumeric()
    .withMessage('NISN harus berupa angka'),
  body('phone')
    .optional({ nullable: true })
    .trim()
    .isLength({ min: 10, max: 15 })
    .withMessage('Nomor telepon harus 10-15 digit')
    .isNumeric()
    .withMessage('Nomor telepon harus berupa angka'),
];

const loginRules = [
  body('email').trim().notEmpty().withMessage('Email wajib diisi').isEmail().withMessage('Format email tidak valid'),
  body('password').notEmpty().withMessage('Password wajib diisi'),
];

const refreshRules = [
  body('refreshToken').notEmpty().withMessage('Refresh token wajib dikirim'),
];

module.exports = { registerRules, loginRules, refreshRules };
