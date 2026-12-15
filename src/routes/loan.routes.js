const express = require('express');
const router = express.Router();

const {
  getLoans,
  getLoanById,
  createLoan,
  returnLoan,
  updateLoan,
  deleteLoan,
} = require('../controllers/loan.controller');
const verifyToken = require('../middlewares/verifyToken');
const authorizeRole = require('../middlewares/authorizeRole');
const { validate, idParam } = require('../validators');
const { createLoanRules, updateLoanRules } = require('../validators/transaction.validator');

// Siswa boleh meminjam sendiri, petugas boleh meminjamkan untuk siswa
router.post('/', verifyToken, createLoanRules, validate, createLoan);

router.get('/', verifyToken, getLoans);
router.get('/:id', verifyToken, idParam, validate, getLoanById);

// Pengembalian boleh dilakukan siswa (miliknya) atau petugas
router.put('/:id/return', verifyToken, idParam, validate, returnLoan);

// Perubahan administratif hanya admin & petugas
router.put('/:id', verifyToken, authorizeRole('admin', 'petugas'), idParam, updateLoanRules, validate, updateLoan);
router.delete('/:id', verifyToken, authorizeRole('admin'), idParam, validate, deleteLoan);

module.exports = router;
