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

router.get('/', verifyToken, getReviews);
router.get('/summary/:bookId', verifyToken, getRatingSummary);
router.get('/:id', verifyToken, getReviewById);

router.post('/', verifyToken, createReview);
router.put('/:id', verifyToken, updateReview);
router.delete('/:id', verifyToken, deleteReview);

module.exports = router;
