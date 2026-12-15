const express = require('express');
const router = express.Router();

const {
  getCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
} = require('../controllers/category.controller');
const verifyToken = require('../middlewares/verifyToken');
const authorizeRole = require('../middlewares/authorizeRole');

router.get('/', verifyToken, getCategories);
router.get('/:id', verifyToken, getCategoryById);
router.post('/', verifyToken, authorizeRole('admin', 'petugas'), createCategory);
router.put('/:id', verifyToken, authorizeRole('admin', 'petugas'), updateCategory);
router.delete('/:id', verifyToken, authorizeRole('admin'), deleteCategory);

module.exports = router;
