const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { getContacts, addContact, deleteContact } = require('../controllers/contactController');

router.use(authenticateToken); // Protect all contact routes

router.get('/', getContacts);
router.post('/', addContact);
router.delete('/:id', deleteContact);

module.exports = router;
