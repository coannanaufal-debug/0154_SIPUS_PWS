const express = require('express');
const router = express.Router();

const {
  getBooks,
  getBookById,
  createBook,
  updateBook,
  deleteBook,
  uploadBookCover,
} = require('../controllers/book.controller');
const verifyToken = require('../middlewares/verifyToken');
const authorizeRole = require('../middlewares/authorizeRole');
const { uploadCover } = require('../middlewares/upload');
const { validate, idParam } = require('../validators');
const { createBookRules, updateBookRules } = require('../validators/book.validator');

// Semua pengguna yang login boleh melihat katalog
router.get('/', verifyToken, getBooks);
router.get('/:id', verifyToken, idParam, validate, getBookById);

// Hanya admin & petugas yang boleh mengubah data buku
router.post('/', verifyToken, authorizeRole('admin', 'petugas'), createBookRules, validate, createBook);
router.put(
  '/:id',
  verifyToken,
  authorizeRole('admin', 'petugas'),
  idParam,
  updateBookRules,
  validate,
  updateBook
);
router.delete('/:id', verifyToken, authorizeRole('admin'), idParam, validate, deleteBook);

// Upload cover buku (multipart/form-data, field: cover)
router.post(
  '/:id/cover',
  verifyToken,
  authorizeRole('admin', 'petugas'),
  idParam,
  validate,
  uploadCover,
  uploadBookCover
);

module.exports = router;
