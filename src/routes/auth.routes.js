const express = require('express');
const router = express.Router();

const { register, login, refresh, logout, me } = require('../controllers/auth.controller');
const verifyToken = require('../middlewares/verifyToken');
const { validate } = require('../validators');
const { registerRules, loginRules, refreshRules } = require('../validators/auth.validator');

router.post('/register', registerRules, validate, register);
router.post('/login', loginRules, validate, login);
router.post('/refresh-token', refreshRules, validate, refresh);
router.post('/logout', verifyToken, logout);
router.get('/me', verifyToken, me);

module.exports = router;
