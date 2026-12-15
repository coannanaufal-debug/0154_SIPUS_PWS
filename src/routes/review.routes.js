const express = require('express');
const router = express.Router();

const {
  getReviews,
  getReviewById,
  getRatingSummary,
  createReview,
  updateReview,
  deleteReview,
} = require('../controllers/review.controller');
const verifyToken = require('../middlewares/verifyToken');
const { validate, idParam } = require('../validators');
const { createReviewRules, updateReviewRules } = require('../validators/transaction.validator');

router.get('/', verifyToken, getReviews);
router.get('/summary/:bookId', verifyToken, getRatingSummary);
router.get('/:id', verifyToken, idParam, validate, getReviewById);

router.post('/', verifyToken, createReviewRules, validate, createReview);
router.put('/:id', verifyToken, idParam, updateReviewRules, validate, updateReview);
router.delete('/:id', verifyToken, idParam, validate, deleteReview);

module.exports = router;
