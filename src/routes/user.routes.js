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

// Seluruh endpoint manajemen pengguna hanya untuk admin
router.use(verifyToken, authorizeRole('admin'));

router.get('/', getUsers);
router.get('/:id', getUserById);
router.post('/', createUser);
router.put('/:id', updateUser);
router.delete('/:id', deactivateUser);
router.put('/:id/activate', activateUser);

module.exports = router;
