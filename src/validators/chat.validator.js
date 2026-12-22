const { body } = require('express-validator');

/**
 * Aturan validasi untuk POST /api/chat.
 * - message wajib, 2-500 karakter
 * - history opsional, maksimal 6 pesan sebelumnya
 *   (dipakai supaya bot masih ingat konteks percakapan singkat)
 */
const chatRules = [
  body('message')
    .trim()
    .notEmpty()
    .withMessage('Pesan wajib diisi')
    .isLength({ min: 2, max: 500 })
    .withMessage('Pesan harus 2-500 karakter'),
  body('history')
    .optional()
    .isArray({ max: 6 })
    .withMessage('Riwayat percakapan maksimal 6 pesan'),
  body('history.*.role')
    .optional()
    .isIn(['user', 'assistant'])
    .withMessage('Peran pada riwayat harus user atau assistant'),
  body('history.*.content')
    .optional()
    .trim()
    .isLength({ min: 1, max: 500 })
    .withMessage('Isi riwayat harus 1-500 karakter'),
];

module.exports = { chatRules };
