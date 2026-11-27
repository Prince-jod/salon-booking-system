const express = require('express');
const router = express.Router();

const {
    createReview,
    getAllReviews,
    getMyReviews,
    replyToReview
} = require('../controllers/reviewController');

const authMiddleware = require('../middleware/authMiddleware');
const adminOrStaffMiddleware = require('../middleware/adminOrStaffMiddleware');

// Public route
router.get('/', getAllReviews);

// Customer routes ('/my' must be above '/:id')
router.get('/my', authMiddleware, getMyReviews);
router.post('/', authMiddleware, createReview);

// Admin or staff route
router.put('/:id/reply', authMiddleware, adminOrStaffMiddleware, replyToReview);

module.exports = router;
