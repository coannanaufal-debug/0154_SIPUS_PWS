const express = require('express');
const router = express.Router();

const {
  getAuthors,
  getAuthorById,
  createAuthor,
  updateAuthor,
  deleteAuthor,
} = require('../controllers/author.controller');
const verifyToken = require('../middlewares/verifyToken');
const authorizeRole = require('../middlewares/authorizeRole');

router.get('/', verifyToken, getAuthors);
router.get('/:id', verifyToken, getAuthorById);
router.post('/', verifyToken, authorizeRole('admin', 'petugas'), createAuthor);
router.put('/:id', verifyToken, authorizeRole('admin', 'petugas'), updateAuthor);
router.delete('/:id', verifyToken, authorizeRole('admin'), deleteAuthor);

module.exports = router;
