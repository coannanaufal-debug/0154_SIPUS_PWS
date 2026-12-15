const express = require('express');
const router = express.Router();

const {
  getLoans,
  getLoanById,
  createLoan,
  updateLoan,
  deleteLoan,
} = require('../controllers/loan.controller');
const verifyToken = require('../middlewares/verifyToken');
const authorizeRole = require('../middlewares/authorizeRole');

// Siswa boleh meminjam sendiri, petugas boleh meminjamkan untuk siswa
router.post('/', verifyToken, createLoan);

router.get('/', verifyToken, getLoans);
router.get('/:id', verifyToken, getLoanById);

// Perubahan administratif hanya admin & petugas
router.put('/:id', verifyToken, authorizeRole('admin', 'petugas'), updateLoan);
router.delete('/:id', verifyToken, authorizeRole('admin'), deleteLoan);

module.exports = router;
