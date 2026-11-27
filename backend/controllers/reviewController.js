const { User, Staff, Service, Appointment, Review } = require('../models/associations');

// Used when we send reviews back: includes customer name, staff name, service name
const reviewDetails = [
    {
        model: User,
        as: 'customer',
        attributes: ['id', 'name']
    },
    {
        model: Service,
        as: 'service',
        attributes: ['id', 'name']
    },
    {
        model: Staff,
        as: 'staff',
        attributes: ['id', 'specialization'],
        include: [{
            model: User,
            attributes: ['id', 'name']
        }]
    }
];


// 1. Create a review (customer)
// Body: { "appointmentId": 1, "rating": 5, "comment": "Great service" }
const createReview = async (req, res) => {
    try {
        const { appointmentId, rating, comment } = req.body;

        if (req.user.role !== 'customer') {
            return res.status(403).json({
                message: 'Only customers can write reviews'
            });
        }

        if (!appointmentId || rating === undefined) {
            return res.status(400).json({
                message: 'appointmentId and rating are required'
            });
        }

        if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
            return res.status(400).json({
                message: 'Rating must be a whole number from 1 to 5'
            });
        }

        const appointment = await Appointment.findByPk(appointmentId);

        if (!appointment) {
            return res.status(404).json({
                message: 'Appointment not found'
            });
        }

        if (appointment.customerId !== req.user.id) {
            return res.status(403).json({
                message: 'You can only review your own appointments'
            });
        }

        if (appointment.status !== 'completed') {
            return res.status(400).json({
                message: 'You can only review completed appointments'
            });
        }

        const existingReview = await Review.findOne({
            where: { appointmentId: appointment.id }
        });

        if (existingReview) {
            return res.status(409).json({
                message: 'You have already reviewed this appointment'
            });
        }

        const review = await Review.create({
            appointmentId: appointment.id,
            customerId: req.user.id,
            staffId: appointment.staffId,
            serviceId: appointment.serviceId,
            rating: rating,
            comment: comment
        });

        const fullReview = await Review.findByPk(review.id, {
            include: reviewDetails
        });

        return res.status(201).json({
            message: 'Review added successfully',
            review: fullReview
        });

    } catch (error) {
        return res.status(500).json({
            message: 'Failed to add review',
            error: error.message
        });
    }
};


// 2. Get all reviews (public)
// Optional filters: ?staffId=1&serviceId=2
const getAllReviews = async (req, res) => {
    try {
        const where = {};

        if (req.query.staffId) {
            where.staffId = req.query.staffId;
        }

        if (req.query.serviceId) {
            where.serviceId = req.query.serviceId;
        }

        const reviews = await Review.findAll({
            where: where,
            include: reviewDetails,
            order: [['createdAt', 'DESC']]
        });

        // Average rating
        let total = 0;

        for (let i = 0; i < reviews.length; i++) {
            total = total + reviews[i].rating;
        }

        let averageRating = 0;

        if (reviews.length > 0) {
            averageRating = Math.round((total / reviews.length) * 10) / 10;
        }

        return res.status(200).json({
            message: 'Reviews fetched successfully',
            count: reviews.length,
            averageRating,
            reviews
        });

    } catch (error) {
        return res.status(500).json({
            message: 'Failed to fetch reviews',
            error: error.message
        });
    }
};


// 3. Get the logged-in customer's reviews
const getMyReviews = async (req, res) => {
    try {
        const reviews = await Review.findAll({
            where: { customerId: req.user.id },
            include: reviewDetails,
            order: [['createdAt', 'DESC']]
        });

        return res.status(200).json({
            message: 'Reviews fetched successfully',
            count: reviews.length,
            reviews
        });

    } catch (error) {
        return res.status(500).json({
            message: 'Failed to fetch reviews',
            error: error.message
        });
    }
};


// 4. Reply to a review (admin, or the staff member who got the review)
// Body: { "reply": "Thank you!" }
const replyToReview = async (req, res) => {
    try {
        const { id } = req.params;
        const { reply } = req.body;

        if (!reply || !String(reply).trim()) {
            return res.status(400).json({
                message: 'Reply text is required'
            });
        }

        const review = await Review.findByPk(id);

        if (!review) {
            return res.status(404).json({
                message: 'Review not found'
            });
        }

        // A staff member can only reply to reviews written about them
        if (req.user.role === 'staff') {
            const staff = await Staff.findOne({
                where: { userId: req.user.id }
            });

            if (!staff || staff.id !== review.staffId) {
                return res.status(403).json({
                    message: 'You can only reply to your own reviews'
                });
            }
        }

        review.reply = String(reply).trim();
        review.repliedAt = new Date();
        await review.save();

        const fullReview = await Review.findByPk(id, {
            include: reviewDetails
        });

        return res.status(200).json({
            message: 'Reply added successfully',
            review: fullReview
        });

    } catch (error) {
        return res.status(500).json({
            message: 'Failed to reply to review',
            error: error.message
        });
    }
};

module.exports = {
    createReview,
    getAllReviews,
    getMyReviews,
    replyToReview
};
