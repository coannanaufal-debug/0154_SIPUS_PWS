const express = require('express');
const router = express.Router();

const { chat } = require('../controllers/chat.controller');
const verifyToken = require('../middlewares/verifyToken');
const { chatLimiter } = require('../middlewares/rateLimiter');
const { validate } = require('../validators');
const { chatRules } = require('../validators/chat.validator');

// Bertanya ke SIPUS Bot. Wajib login supaya data yang dipakai hanya milik sendiri.
router.post('/', verifyToken, chatLimiter, chatRules, validate, chat);

module.exports = router;
