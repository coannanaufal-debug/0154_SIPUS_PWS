const express = require('express');
const router = express.Router();

const {
  getBooks,
  getBookById,
  createBook,
  updateBook,
  deleteBook,
} = require('../controllers/book.controller');
const verifyToken = require('../middlewares/verifyToken');
const authorizeRole = require('../middlewares/authorizeRole');

// Semua orang yang login boleh melihat katalog
router.get('/', verifyToken, getBooks);
router.get('/:id', verifyToken, getBookById);

// Hanya admin & petugas yang boleh mengubah data buku
router.post('/', verifyToken, authorizeRole('admin', 'petugas'), createBook);
router.put('/:id', verifyToken, authorizeRole('admin', 'petugas'), updateBook);
router.delete('/:id', verifyToken, authorizeRole('admin'), deleteBook);

module.exports = router;
