const express = require('express');
const router = express.Router();
const mediaController = require('../controllers/mediaController');
const { uploadEngine } = require('../middleware/upload');
const { authenticateToken } = require('../middleware/auth');

router.post('/upload', authenticateToken, uploadEngine, mediaController.uploadAndStitchMedia);

module.exports = router;
