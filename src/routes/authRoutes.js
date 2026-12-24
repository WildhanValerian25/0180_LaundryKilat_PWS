const express = require('express');
const router = express.Router();
const auth = require('../controllers/authController');
const { verifyToken } = require('../middleware/auth');
const { batasLogin } = require('../middleware/rateLimiter');

router.post('/register', auth.register);
router.post('/login', batasLogin, auth.login);
router.post('/refresh', auth.refresh);
router.post('/logout', auth.logout);
router.get('/me', verifyToken, auth.me);
router.put('/me', verifyToken, auth.updateMe);

module.exports = router;
