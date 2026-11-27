const cron = require('node-cron');
const { Op } = require('sequelize');

const { Appointment } = require('../models/associations');
const { sendReminderEmail } = require('../services/emailService');
const { timeToMinutes, makeDateTime, formatDate } = require('../utils/timeHelpers');

// ---------------------------------------------------------------
// Job 1: reminder emails
// Sends a reminder for confirmed appointments that start within
// the next 24 hours. reminderSent stops us sending it twice.
// ---------------------------------------------------------------
const sendReminders = async () => {
    try {
        const now = new Date();
        const oneDayLater = new Date(now.getTime() + 24 * 60 * 60 * 1000);

        // Appointments in the next 24 hours can only be today or tomorrow
        const todayString = formatDate(now);
        const tomorrowString = formatDate(oneDayLater);

        const appointments = await Appointment.findAll({
            where: {
                status: 'confirmed',
                reminderSent: false,
                appointmentDate: [todayString, tomorrowString]
            }
        });

        let sentCount = 0;

        for (let i = 0; i < appointments.length; i++) {
            const appointment = appointments[i];

            const startMinutes = timeToMinutes(appointment.startTime);
            const startDateTime = makeDateTime(appointment.appointmentDate, startMinutes);

            // Skip appointments that already started or are more than 24 hours away
            if (startDateTime <= now || startDateTime > oneDayLater) {
                continue;
            }

            const sent = await sendReminderEmail(appointment.id);

            if (sent) {
                appointment.reminderSent = true;
                await appointment.save();
                sentCount = sentCount + 1;
            }
        }

        console.log('Reminder job finished. Reminders sent: ' + sentCount);
        return sentCount;

    } catch (error) {
        console.error('Reminder job failed:', error.message);
        return 0;
    }
};


// ---------------------------------------------------------------
// Job 2: cancel appointments that were never paid
// A pending + unpaid appointment blocks the time slot. If the customer
// does not pay within PAYMENT_TIMEOUT_MINUTES (default 30), we cancel it
// so other customers can book that time.
// Set PAYMENT_TIMEOUT_MINUTES=0 in .env to turn this job off.
// ---------------------------------------------------------------
const cancelUnpaidAppointments = async () => {
    try {
        let timeoutMinutes = 30;

        if (process.env.PAYMENT_TIMEOUT_MINUTES !== undefined) {
            timeoutMinutes = Number(process.env.PAYMENT_TIMEOUT_MINUTES);
        }

        if (timeoutMinutes <= 0) {
            return 0;
        }

        const cutoff = new Date(Date.now() - timeoutMinutes * 60 * 1000);

        const oldAppointments = await Appointment.findAll({
            where: {
                status: 'pending',
                paymentStatus: 'unpaid',
                createdAt: { [Op.lt]: cutoff }
            }
        });

        for (let i = 0; i < oldAppointments.length; i++) {
            oldAppointments[i].status = 'cancelled';
            oldAppointments[i].cancelReason = 'Payment not completed in time';
            await oldAppointments[i].save();
        }

        if (oldAppointments.length > 0) {
            console.log('Cancelled unpaid appointments: ' + oldAppointments.length);
        }

        return oldAppointments.length;

    } catch (error) {
        console.error('Unpaid appointments job failed:', error.message);
        return 0;
    }
};


// Starts both jobs. Called once from server.js
const startScheduledJobs = () => {
    // every hour, at minute 0
    cron.schedule('0 * * * *', sendReminders);

    // every 10 minutes
    cron.schedule('*/10 * * * *', cancelUnpaidAppointments);

    console.log('Scheduled jobs started');
};

module.exports = {
    sendReminders,
    cancelUnpaidAppointments,
    startScheduledJobs
};
