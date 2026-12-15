const express = require('express');
const router = express.Router();

const {
  getFines,
  getFineById,
  createFine,
  updateFine,
  payFine,
  deleteFine,
} = require('../controllers/fine.controller');
const verifyToken = require('../middlewares/verifyToken');
const authorizeRole = require('../middlewares/authorizeRole');

router.get('/', verifyToken, getFines);
router.get('/:id', verifyToken, getFineById);

router.post('/', verifyToken, authorizeRole('admin', 'petugas'), createFine);
router.put('/:id', verifyToken, authorizeRole('admin', 'petugas'), updateFine);

// Pembayaran boleh dilakukan siswa (denda miliknya) atau petugas
router.put('/:id/pay', verifyToken, payFine);

router.delete('/:id', verifyToken, authorizeRole('admin'), deleteFine);

module.exports = router;
