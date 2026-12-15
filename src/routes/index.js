const express = require('express');
const router = express.Router();

const authRoutes = require('./auth.routes');
const bookRoutes = require('./book.routes');
const authorRoutes = require('./author.routes');
const categoryRoutes = require('./category.routes');
const loanRoutes = require('./loan.routes');
const fineRoutes = require('./fine.routes');
const reservationRoutes = require('./reservation.routes');
const reviewRoutes = require('./review.routes');

/** Rute utama: semua endpoint API didaftarkan di sini. */
router.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'SIPUS API - REST API Perpustakaan Sekolah',
    data: {
      version: '1.0.0',
      endpoints: {
        auth: '/api/auth',
        books: '/api/books',
        authors: '/api/authors',
        categories: '/api/categories',
        loans: '/api/loans',
        fines: '/api/fines',
        reservations: '/api/reservations',
        reviews: '/api/reviews',
      },
    },
  });
});

router.use('/auth', authRoutes);
router.use('/books', bookRoutes);
router.use('/authors', authorRoutes);
router.use('/categories', categoryRoutes);
router.use('/loans', loanRoutes);
router.use('/fines', fineRoutes);
router.use('/reservations', reservationRoutes);
router.use('/reviews', reviewRoutes);

module.exports = router;
