const express = require('express');
const router = express.Router();

const {
    addAvailability,
    getAvailability,
    deleteAvailability
} = require('../controllers/availabilityController');

const authMiddleware = require('../middleware/authMiddleware');
const adminMiddleware = require('../middleware/adminMiddleware');

// Public route
router.get('/:staffId/availability', getAvailability);

// Admin-only routes
router.post('/:staffId/availability', authMiddleware, adminMiddleware, addAvailability);
router.delete('/:staffId/availability/:availabilityId', authMiddleware, adminMiddleware, deleteAvailability);

module.exports = router;
