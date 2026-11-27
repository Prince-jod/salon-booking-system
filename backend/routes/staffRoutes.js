const express = require('express');
const router = express.Router();

const {
    createStaff,
    getAllStaff,
    getStaffById,
    updateStaff,
    deleteStaff
} = require('../controllers/staffcontroller');

const authMiddleware = require('../middleware/authMiddleware');
const adminMiddleware = require('../middleware/adminMiddleware');

// Public routes
router.get('/', getAllStaff);
router.get('/:id', getStaffById);

// Admin-only routes
router.post('/', authMiddleware, adminMiddleware, createStaff);
router.put('/:id', authMiddleware, adminMiddleware, updateStaff);
router.delete('/:id', authMiddleware, adminMiddleware, deleteStaff);

module.exports = router;