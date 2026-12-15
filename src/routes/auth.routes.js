const express = require('express');
const router = express.Router();

const { register, login, refresh, logout, me } = require('../controllers/auth.controller');
const verifyToken = require('../middlewares/verifyToken');

router.post('/register', register);
router.post('/login', login);
router.post('/refresh-token', refresh);
router.post('/logout', verifyToken, logout);
router.get('/me', verifyToken, me);

module.exports = router;
