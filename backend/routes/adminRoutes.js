const express = require('express');
const router = express.Router();

const {
    getDashboard,
    getRevenue,
    getCustomers,
    getAllStaffForAdmin
} = require('../controllers/adminController');

const authMiddleware = require('../middleware/authMiddleware');
const adminMiddleware = require('../middleware/adminMiddleware');

// Every route in this file is admin only
router.get('/dashboard', authMiddleware, adminMiddleware, getDashboard);
router.get('/revenue', authMiddleware, adminMiddleware, getRevenue);
router.get('/customers', authMiddleware, adminMiddleware, getCustomers);
router.get('/staff', authMiddleware, adminMiddleware, getAllStaffForAdmin);

module.exports = router;
