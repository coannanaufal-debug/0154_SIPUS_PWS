const express = require('express');
const router = express.Router();

const {
  getReservations,
  getReservationById,
  createReservation,
  updateReservation,
  cancelReservation,
} = require('../controllers/reservation.controller');
const verifyToken = require('../middlewares/verifyToken');
const authorizeRole = require('../middlewares/authorizeRole');

router.get('/', verifyToken, getReservations);
router.get('/:id', verifyToken, getReservationById);

// Siswa boleh masuk antrean sendiri
router.post('/', verifyToken, createReservation);

// Status antrean diubah oleh petugas
router.put('/:id', verifyToken, authorizeRole('admin', 'petugas'), updateReservation);

// Pembatalan boleh oleh pemilik antrean atau admin
router.delete('/:id', verifyToken, cancelReservation);

module.exports = router;
