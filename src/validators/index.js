const { body, param, query, validationResult } = require('express-validator');

/**
 * Menjalankan semua aturan validasi lalu mengumpulkan hasilnya.
 * Kalau ada yang gagal, balas 422 dengan daftar kolom yang salah.
 */
function validate(req, res, next) {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(422).json({
      success: false,
      message: 'Data yang dikirim belum lengkap atau tidak sesuai',
      details: errors.array().map((e) => ({
        field: e.path,
        message: e.msg,
        value: e.value,
      })),
    });
  }

  return next();
}

/** Aturan umum: parameter :id harus angka bulat positif */
const idParam = [param('id').isInt({ min: 1 }).withMessage('ID harus berupa angka')];

module.exports = { body, param, query, validate, idParam };
