const { User, Staff, Service, StaffAvailability, Appointment } = require('../models/associations');
const { sequelize } = require('../config/db');
const { checkSlot } = require('../services/slotService');
const { sendConfirmationEmail, sendCancellationEmail } = require('../services/emailService');
const {
    timeToMinutes,
    minutesToTime,
    isValidTime,
    isValidDate,
    getDayOfWeek,
    isInPast
} = require('../utils/timeHelpers');

// This include is used whenever we want to show full appointment details
// (service name, staff name, customer name) instead of only ids.
const appointmentDetails = [
    {
        model: Service,
        as: 'service',
        attributes: ['id', 'name', 'duration', 'price']
    },
    {
        model: Staff,
        as: 'staff',
        attributes: ['id', 'specialization'],
        include: [{
            model: User,
            attributes: ['id', 'name']
        }]
    },
    {
        model: User,
        as: 'customer',
        attributes: ['id', 'name', 'email', 'phone']
    }
];


// 1. Get available slots (public)
// GET /api/appointments/slots?staffId=1&serviceId=2&date=2026-11-20
const getAvailableSlots = async (req, res) => {
    try {
        const { staffId, serviceId, date } = req.query;

        if (!staffId || !serviceId || !date) {
            return res.status(400).json({
                message: 'staffId, serviceId and date are required'
            });
        }

        if (!isValidDate(date)) {
            return res.status(400).json({
                message: 'Date must be in YYYY-MM-DD format'
            });
        }

        const staff = await Staff.findByPk(staffId);
        const service = await Service.findByPk(serviceId);

        if (!staff || !staff.isAvailable) {
            return res.status(404).json({
                message: 'Active staff not found'
            });
        }

        if (!service || !service.isActive) {
            return res.status(404).json({
                message: 'Active service not found'
            });
        }

        const providesService = await staff.hasService(service);

        if (!providesService) {
            return res.status(400).json({
                message: 'This staff member does not provide the selected service'
            });
        }

        const dayOfWeek = getDayOfWeek(date);

        const workingTimes = await StaffAvailability.findAll({
            where: {
                staffId: staffId,
                dayOfWeek: dayOfWeek
            },
            order: [['startTime', 'ASC']]
        });

        const slots = [];
        const stepMinutes = 30; // a new slot starts every 30 minutes

        for (let i = 0; i < workingTimes.length; i++) {
            const workStart = timeToMinutes(workingTimes[i].startTime);
            const workEnd = timeToMinutes(workingTimes[i].endTime);

            let start = workStart;

            while (start + service.duration <= workEnd) {
                const end = start + service.duration;

                if (!isInPast(date, start)) {
                    const result = await checkSlot(staffId, date, start, end);

                    if (result.ok) {
                        slots.push({
                            startTime: minutesToTime(start),
                            endTime: minutesToTime(end)
                        });
                    }
                }

                start = start + stepMinutes;
            }
        }

        return res.status(200).json({
            message: 'Available slots fetched successfully',
            date,
            count: slots.length,
            slots
        });

    } catch (error) {
        return res.status(500).json({
            message: 'Failed to fetch slots',
            error: error.message
        });
    }
};


// 2. Create appointment (customer only)
const createAppointment = async (req, res) => {
    let transaction = null;

    try {
        const { staffId, serviceId, appointmentDate, startTime, notes } = req.body;

        // Only customers can book
        if (req.user.role !== 'customer') {
            return res.status(403).json({
                message: 'Only customers can book appointments'
            });
        }

        // ---------- Validate input ----------
        if (!staffId || !serviceId || !appointmentDate || !startTime) {
            return res.status(400).json({
                message: 'staffId, serviceId, appointmentDate and startTime are required'
            });
        }

        if (!isValidDate(appointmentDate)) {
            return res.status(400).json({
                message: 'appointmentDate must be in YYYY-MM-DD format'
            });
        }

        if (!isValidTime(startTime)) {
            return res.status(400).json({
                message: 'startTime must be in HH:MM format, example 10:30'
            });
        }

        const startMinutes = timeToMinutes(startTime);

        if (isInPast(appointmentDate, startMinutes)) {
            return res.status(400).json({
                message: 'Cannot book an appointment in the past'
            });
        }

        // ---------- Database checks inside a transaction ----------
        // A transaction makes sure the checks and the insert happen together.
        transaction = await sequelize.transaction();

        // Lock the staff row. If two customers try to book the same staff
        // at the same moment, the second one waits until the first one
        // finishes. This stops double booking.
        const staff = await Staff.findByPk(staffId, {
            transaction,
            lock: transaction.LOCK.UPDATE
        });

        if (!staff || !staff.isAvailable) {
            await transaction.rollback();

            return res.status(404).json({
                message: 'Active staff not found'
            });
        }

        const service = await Service.findByPk(serviceId, { transaction });

        if (!service || !service.isActive) {
            await transaction.rollback();

            return res.status(404).json({
                message: 'Active service not found'
            });
        }

        // Does this staff member provide this service?
        const providesService = await staff.hasService(service, { transaction });

        if (!providesService) {
            await transaction.rollback();

            return res.status(400).json({
                message: 'This staff member does not provide the selected service'
            });
        }

        // End time = start time + service duration
        const endMinutes = startMinutes + service.duration;

        // Working hours + overlap check
        const slotResult = await checkSlot(
            staff.id,
            appointmentDate,
            startMinutes,
            endMinutes,
            transaction
        );

        if (!slotResult.ok) {
            await transaction.rollback();

            return res.status(409).json({
                message: slotResult.message
            });
        }

        const appointment = await Appointment.create({
            customerId: req.user.id,
            staffId: staff.id,
            serviceId: service.id,
            appointmentDate: appointmentDate,
            startTime: startTime,
            endTime: minutesToTime(endMinutes),
            price: service.price,
            notes: notes,
            status: 'pending',
            paymentStatus: 'unpaid'
        }, { transaction });

        await transaction.commit();

        const fullAppointment = await Appointment.findByPk(appointment.id, {
            include: appointmentDetails
        });

        return res.status(201).json({
            message: 'Appointment booked successfully',
            appointment: fullAppointment
        });

    } catch (error) {
        if (transaction && !transaction.finished) {
            await transaction.rollback();
        }

        return res.status(500).json({
            message: 'Failed to create appointment',
            error: error.message
        });
    }
};


// 3. Get logged-in customer's appointments
const getMyAppointments = async (req, res) => {
    try {
        const where = { customerId: req.user.id };

        if (req.query.status) {
            where.status = req.query.status;
        }

        const appointments = await Appointment.findAll({
            where: where,
            include: appointmentDetails,
            order: [['appointmentDate', 'DESC'], ['startTime', 'DESC']]
        });

        return res.status(200).json({
            message: 'Appointments fetched successfully',
            count: appointments.length,
            appointments
        });

    } catch (error) {
        return res.status(500).json({
            message: 'Failed to fetch appointments',
            error: error.message
        });
    }
};


// 4. Get all appointments (admin only)
// Optional filters: ?status=pending&date=2026-11-20&staffId=1
const getAllAppointments = async (req, res) => {
    try {
        const where = {};

        if (req.query.status) {
            where.status = req.query.status;
        }

        if (req.query.date) {
            where.appointmentDate = req.query.date;
        }

        if (req.query.staffId) {
            where.staffId = req.query.staffId;
        }

        const appointments = await Appointment.findAll({
            where: where,
            include: appointmentDetails,
            order: [['appointmentDate', 'DESC'], ['startTime', 'DESC']]
        });

        return res.status(200).json({
            message: 'Appointments fetched successfully',
            count: appointments.length,
            appointments
        });

    } catch (error) {
        return res.status(500).json({
            message: 'Failed to fetch appointments',
            error: error.message
        });
    }
};


// 5. Get appointment by ID
// Admin: any appointment. Customer: only own. Staff: only assigned to them.
const getAppointmentById = async (req, res) => {
    try {
        const { id } = req.params;

        const appointment = await Appointment.findByPk(id, {
            include: appointmentDetails
        });

        if (!appointment) {
            return res.status(404).json({
                message: 'Appointment not found'
            });
        }

        if (req.user.role === 'customer' && appointment.customerId !== req.user.id) {
            return res.status(403).json({
                message: 'You can only view your own appointments'
            });
        }

        if (req.user.role === 'staff') {
            const staff = await Staff.findOne({
                where: { userId: req.user.id }
            });

            if (!staff || staff.id !== appointment.staffId) {
                return res.status(403).json({
                    message: 'You can only view your own appointments'
                });
            }
        }

        return res.status(200).json({
            message: 'Appointment fetched successfully',
            appointment
        });

    } catch (error) {
        return res.status(500).json({
            message: 'Failed to fetch appointment',
            error: error.message
        });
    }
};


// 6. Confirm appointment (admin only)
// Allowed only when the status is 'pending'
const confirmAppointment = async (req, res) => {
    try {
        const { id } = req.params;

        const appointment = await Appointment.findByPk(id);

        if (!appointment) {
            return res.status(404).json({
                message: 'Appointment not found'
            });
        }

        if (appointment.status !== 'pending') {
            return res.status(400).json({
                message: 'Only pending appointments can be confirmed. Current status: ' + appointment.status
            });
        }

        appointment.status = 'confirmed';
        await appointment.save();

        await sendConfirmationEmail(appointment.id);

        const fullAppointment = await Appointment.findByPk(id, {
            include: appointmentDetails
        });

        return res.status(200).json({
            message: 'Appointment confirmed successfully',
            appointment: fullAppointment
        });

    } catch (error) {
        return res.status(500).json({
            message: 'Failed to confirm appointment',
            error: error.message
        });
    }
};


// 7. Cancel appointment (admin or the customer who booked it)
// Allowed only when the status is 'pending' or 'confirmed'
const cancelAppointment = async (req, res) => {
    try {
        const { id } = req.params;
        const { reason } = req.body;

        const appointment = await Appointment.findByPk(id);

        if (!appointment) {
            return res.status(404).json({
                message: 'Appointment not found'
            });
        }

        const isAdmin = req.user.role === 'admin';
        const isOwner = appointment.customerId === req.user.id;

        if (!isAdmin && !isOwner) {
            return res.status(403).json({
                message: 'You can only cancel your own appointments'
            });
        }

        if (appointment.status !== 'pending' && appointment.status !== 'confirmed') {
            return res.status(400).json({
                message: 'This appointment cannot be cancelled. Current status: ' + appointment.status
            });
        }

        if (reason) {
            appointment.cancelReason = String(reason).trim();
        } else if (isAdmin) {
            appointment.cancelReason = 'Cancelled by salon';
        } else {
            appointment.cancelReason = 'Cancelled by customer';
        }

        appointment.status = 'cancelled';
        await appointment.save();

        await sendCancellationEmail(appointment.id);

        const fullAppointment = await Appointment.findByPk(id, {
            include: appointmentDetails
        });

        return res.status(200).json({
            message: 'Appointment cancelled successfully',
            appointment: fullAppointment
        });

    } catch (error) {
        return res.status(500).json({
            message: 'Failed to cancel appointment',
            error: error.message
        });
    }
};


// 8. Reschedule appointment (admin or the customer who booked it)
// Body: { "appointmentDate": "2026-11-25", "startTime": "11:00" }
const rescheduleAppointment = async (req, res) => {
    let transaction = null;

    try {
        const { id } = req.params;
        const { appointmentDate, startTime } = req.body;

        if (!appointmentDate || !startTime) {
            return res.status(400).json({
                message: 'appointmentDate and startTime are required'
            });
        }

        if (!isValidDate(appointmentDate)) {
            return res.status(400).json({
                message: 'appointmentDate must be in YYYY-MM-DD format'
            });
        }

        if (!isValidTime(startTime)) {
            return res.status(400).json({
                message: 'startTime must be in HH:MM format, example 10:30'
            });
        }

        const startMinutes = timeToMinutes(startTime);

        if (isInPast(appointmentDate, startMinutes)) {
            return res.status(400).json({
                message: 'Cannot reschedule to a past time'
            });
        }

        transaction = await sequelize.transaction();

        const appointment = await Appointment.findByPk(id, {
            transaction,
            lock: transaction.LOCK.UPDATE
        });

        if (!appointment) {
            await transaction.rollback();

            return res.status(404).json({
                message: 'Appointment not found'
            });
        }

        const isAdmin = req.user.role === 'admin';
        const isOwner = appointment.customerId === req.user.id;

        if (!isAdmin && !isOwner) {
            await transaction.rollback();

            return res.status(403).json({
                message: 'You can only reschedule your own appointments'
            });
        }

        if (appointment.status !== 'pending' && appointment.status !== 'confirmed') {
            await transaction.rollback();

            return res.status(400).json({
                message: 'This appointment cannot be rescheduled. Current status: ' + appointment.status
            });
        }

        // Lock the staff row so nobody books the same time while we check
        await Staff.findByPk(appointment.staffId, {
            transaction,
            lock: transaction.LOCK.UPDATE
        });

        const service = await Service.findByPk(appointment.serviceId, { transaction });

        const endMinutes = startMinutes + service.duration;

        // The last argument skips this appointment itself in the overlap check
        const slotResult = await checkSlot(
            appointment.staffId,
            appointmentDate,
            startMinutes,
            endMinutes,
            transaction,
            appointment.id
        );

        if (!slotResult.ok) {
            await transaction.rollback();

            return res.status(409).json({
                message: slotResult.message
            });
        }

        appointment.appointmentDate = appointmentDate;
        appointment.startTime = startTime;
        appointment.endTime = minutesToTime(endMinutes);
        appointment.reminderSent = false; // send a new reminder for the new time

        await appointment.save({ transaction });
        await transaction.commit();

        const fullAppointment = await Appointment.findByPk(id, {
            include: appointmentDetails
        });

        return res.status(200).json({
            message: 'Appointment rescheduled successfully',
            appointment: fullAppointment
        });

    } catch (error) {
        if (transaction && !transaction.finished) {
            await transaction.rollback();
        }

        return res.status(500).json({
            message: 'Failed to reschedule appointment',
            error: error.message
        });
    }
};


// 9. Mark appointment as completed (admin only)
// Allowed only when the status is 'confirmed'
const completeAppointment = async (req, res) => {
    try {
        const { id } = req.params;

        const appointment = await Appointment.findByPk(id);

        if (!appointment) {
            return res.status(404).json({
                message: 'Appointment not found'
            });
        }

        if (appointment.status !== 'confirmed') {
            return res.status(400).json({
                message: 'Only confirmed appointments can be completed. Current status: ' + appointment.status
            });
        }

        appointment.status = 'completed';
        await appointment.save();

        const fullAppointment = await Appointment.findByPk(id, {
            include: appointmentDetails
        });

        return res.status(200).json({
            message: 'Appointment marked as completed',
            appointment: fullAppointment
        });

    } catch (error) {
        return res.status(500).json({
            message: 'Failed to complete appointment',
            error: error.message
        });
    }
};

module.exports = {
    getAvailableSlots,
    createAppointment,
    getMyAppointments,
    getAllAppointments,
    getAppointmentById,
    confirmAppointment,
    cancelAppointment,
    rescheduleAppointment,
    completeAppointment
};
