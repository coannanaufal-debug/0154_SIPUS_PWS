const express = require('express');
const router = express.Router();

const authRoutes = require('./auth.routes');
const bookRoutes = require('./book.routes');
const authorRoutes = require('./author.routes');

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
      },
    },
  });
});

router.use('/auth', authRoutes);
router.use('/books', bookRoutes);
router.use('/authors', authorRoutes);

module.exports = router;
