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
const { validate, idParam } = require('../validators');
const {
  createReservationRules,
  updateReservationRules,
} = require('../validators/transaction.validator');

router.get('/', verifyToken, getReservations);
router.get('/:id', verifyToken, idParam, validate, getReservationById);

// Siswa boleh masuk antrean sendiri
router.post('/', verifyToken, createReservationRules, validate, createReservation);

// Status antrean diubah oleh petugas
router.put(
  '/:id',
  verifyToken,
  authorizeRole('admin', 'petugas'),
  idParam,
  updateReservationRules,
  validate,
  updateReservation
);

// Pembatalan boleh oleh pemilik antrean atau admin
router.delete('/:id', verifyToken, idParam, validate, cancelReservation);

module.exports = router;
