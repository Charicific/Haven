const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { validateRegistration } = require('../validators/userValidator');
const { registerUser, getMe } = require('../controllers/userController');

// Require valid Firebase JWT for all user endpoints
router.use(authenticateToken);

router.post('/register', validateRegistration, registerUser);
router.get('/me', getMe);

module.exports = router;
