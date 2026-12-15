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
const { validate, idParam } = require('../validators');
const { createFineRules, payFineRules } = require('../validators/transaction.validator');

router.get('/', verifyToken, getFines);
router.get('/:id', verifyToken, idParam, validate, getFineById);

router.post('/', verifyToken, authorizeRole('admin', 'petugas'), createFineRules, validate, createFine);
router.put('/:id', verifyToken, authorizeRole('admin', 'petugas'), idParam, validate, updateFine);

// Pembayaran boleh dilakukan siswa (denda miliknya) atau petugas
router.put('/:id/pay', verifyToken, idParam, payFineRules, validate, payFine);

router.delete('/:id', verifyToken, authorizeRole('admin'), idParam, validate, deleteFine);

module.exports = router;
