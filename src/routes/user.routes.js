const express = require('express');
const router = express.Router();

const {
  getUsers,
  getUserById,
  createUser,
  updateUser,
  deactivateUser,
  activateUser,
} = require('../controllers/user.controller');
const verifyToken = require('../middlewares/verifyToken');
const authorizeRole = require('../middlewares/authorizeRole');
const { validate, idParam } = require('../validators');
const { createUserRules, updateUserRules } = require('../validators/user.validator');

// Seluruh endpoint manajemen pengguna hanya untuk admin
router.use(verifyToken, authorizeRole('admin'));

router.get('/', getUsers);
router.get('/:id', idParam, validate, getUserById);
router.post('/', createUserRules, validate, createUser);
router.put('/:id', idParam, updateUserRules, validate, updateUser);
router.delete('/:id', idParam, validate, deactivateUser);
router.put('/:id/activate', idParam, validate, activateUser);

module.exports = router;
