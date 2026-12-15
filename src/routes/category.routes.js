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
const { validate, idParam } = require('../validators');
const { createCategoryRules, updateCategoryRules } = require('../validators/catalog.validator');

router.get('/', verifyToken, getCategories);
router.get('/:id', verifyToken, idParam, validate, getCategoryById);

router.post('/', verifyToken, authorizeRole('admin', 'petugas'), createCategoryRules, validate, createCategory);
router.put(
  '/:id',
  verifyToken,
  authorizeRole('admin', 'petugas'),
  idParam,
  updateCategoryRules,
  validate,
  updateCategory
);
router.delete('/:id', verifyToken, authorizeRole('admin'), idParam, validate, deleteCategory);

module.exports = router;
