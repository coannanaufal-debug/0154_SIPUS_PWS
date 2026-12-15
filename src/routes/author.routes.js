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
const { validate, idParam } = require('../validators');
const { createAuthorRules, updateAuthorRules } = require('../validators/catalog.validator');

router.get('/', verifyToken, getAuthors);
router.get('/:id', verifyToken, idParam, validate, getAuthorById);

router.post('/', verifyToken, authorizeRole('admin', 'petugas'), createAuthorRules, validate, createAuthor);
router.put('/:id', verifyToken, authorizeRole('admin', 'petugas'), idParam, updateAuthorRules, validate, updateAuthor);
router.delete('/:id', verifyToken, authorizeRole('admin'), idParam, validate, deleteAuthor);

module.exports = router;
