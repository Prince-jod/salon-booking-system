const express = require('express');
const router = express.Router();

const controller = require('../controllers/staffServiceController');

const authMiddleware = require('../middleware/authMiddleware');
const adminMiddleware = require('../middleware/adminMiddleware');

// Admin routes
router.post(
    '/:staffId/services',
    authMiddleware,
    adminMiddleware,
    controller.assignService
);

router.delete(
    '/:staffId/services/:serviceId',
    authMiddleware,
    adminMiddleware,
    controller.removeService
);

// Public route
router.get(
    '/:staffId/services',
    controller.getStaffServices
);

module.exports = router;