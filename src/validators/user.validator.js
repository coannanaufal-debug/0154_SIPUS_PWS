const { body } = require('express-validator');

const createUserRules = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Nama wajib diisi')
    .isLength({ min: 3, max: 100 })
    .withMessage('Nama harus 3-100 karakter'),
  body('email').trim().notEmpty().withMessage('Email wajib diisi').isEmail().withMessage('Format email tidak valid'),
  body('password')
    .notEmpty()
    .withMessage('Password wajib diisi')
    .isLength({ min: 8 })
    .withMessage('Password minimal 8 karakter'),
  body('role')
    .optional()
    .isIn(['admin', 'petugas', 'siswa'])
    .withMessage('Role harus admin, petugas, atau siswa'),
];

const updateUserRules = [
  body('name').optional().trim().isLength({ min: 3, max: 100 }).withMessage('Nama harus 3-100 karakter'),
  body('email').optional().trim().isEmail().withMessage('Format email tidak valid'),
  body('password').optional().isLength({ min: 8 }).withMessage('Password minimal 8 karakter'),
  body('role').optional().isIn(['admin', 'petugas', 'siswa']).withMessage('Role tidak valid'),
  body('is_active').optional().isBoolean().withMessage('Status aktif harus true atau false'),
];

module.exports = { createUserRules, updateUserRules };
