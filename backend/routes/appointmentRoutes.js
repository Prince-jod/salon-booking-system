const express = require('express');
const router = express.Router();

const {
    getAvailableSlots,
    createAppointment,
    getMyAppointments,
    getAllAppointments,
    getAppointmentById,
    confirmAppointment,
    cancelAppointment,
    rescheduleAppointment,
    completeAppointment
} = require('../controllers/appointmentController');

const authMiddleware = require('../middleware/authMiddleware');
const adminMiddleware = require('../middleware/adminMiddleware');

// Public route (must be above '/:id')
router.get('/slots', getAvailableSlots);

// Customer routes
router.post('/', authMiddleware, createAppointment);
router.get('/my', authMiddleware, getMyAppointments);

// Admin route
router.get('/', authMiddleware, adminMiddleware, getAllAppointments);

// Admin, customer (own) or staff (own)
router.get('/:id', authMiddleware, getAppointmentById);

// Appointment management
router.put('/:id/confirm', authMiddleware, adminMiddleware, confirmAppointment);
router.put('/:id/complete', authMiddleware, adminMiddleware, completeAppointment);
router.put('/:id/cancel', authMiddleware, cancelAppointment);
router.put('/:id/reschedule', authMiddleware, rescheduleAppointment);

module.exports = router;
