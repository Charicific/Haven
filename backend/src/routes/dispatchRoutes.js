const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { dispatchEmergency } = require('../controllers/dispatchController');

router.use(authenticateToken);

// Trigger emergency dispatch flow
router.post('/emergency', dispatchEmergency);

module.exports = router;
