const express = require('express');
const router = express.Router();

const authRoutes = require('./auth.routes');

/** Rute utama: semua endpoint API didaftarkan di sini. */
router.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'SIPUS API - REST API Perpustakaan Sekolah',
    data: {
      version: '1.0.0',
      endpoints: {
        auth: '/api/auth',
      },
    },
  });
});

router.use('/auth', authRoutes);

module.exports = router;
