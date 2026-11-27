const { Appointment, User, Staff, Service } = require('../models/associations');
const { getTransporter } = require('../config/mailer');

// Loads one appointment with customer, staff and service details
const loadAppointment = async (appointmentId) => {
    const appointment = await Appointment.findByPk(appointmentId, {
        include: [
            {
                model: User,
                as: 'customer',
                attributes: ['id', 'name', 'email']
            },
            {
                model: Service,
                as: 'service',
                attributes: ['id', 'name', 'duration']
            },
            {
                model: Staff,
                as: 'staff',
                attributes: ['id'],
                include: [{
                    model: User,
                    attributes: ['id', 'name']
                }]
            }
        ]
    });

    return appointment;
};

// Builds the appointment details lines used in every email
const buildDetails = (appointment) => {
    const startTime = String(appointment.startTime).substring(0, 5);
    const endTime = String(appointment.endTime).substring(0, 5);

    return [
        'Service: ' + appointment.service.name,
        'Stylist: ' + appointment.staff.User.name,
        'Date: ' + appointment.appointmentDate,
        'Time: ' + startTime + ' - ' + endTime,
        'Price: Rs. ' + appointment.price
    ];
};

// Stops names like "<b>" from being treated as HTML in the email
const escapeHtml = (text) => {
    return String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
};

// Sends one email. Returns true if sent, false if not.
// An email problem must never break the booking, so we catch errors here.
const sendEmail = async (to, subject, lines) => {
    const transporter = getTransporter();

    if (transporter === null) {
        console.log('Email is not configured. Skipped email to ' + to + ': ' + subject);
        return false;
    }

    try {
        const text = lines.join('\n');
        const html = '<div style="font-family: Arial, sans-serif;">' +
            lines.map((line) => '<p>' + escapeHtml(line) + '</p>').join('') +
            '</div>';

        await transporter.sendMail({
            from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
            to: to,
            subject: subject,
            text: text,
            html: html
        });

        console.log('Email sent to ' + to + ': ' + subject);
        return true;

    } catch (error) {
        console.error('Email failed:', error.message);
        return false;
    }
};

const sendConfirmationEmail = async (appointmentId) => {
    const appointment = await loadAppointment(appointmentId);

    if (!appointment) {
        return false;
    }

    const lines = ['Hi ' + appointment.customer.name + ',', 'Your appointment is confirmed.'];
    const allLines = lines.concat(buildDetails(appointment), ['Thank you for choosing us!']);

    return sendEmail(appointment.customer.email, 'Appointment confirmed', allLines);
};

const sendCancellationEmail = async (appointmentId) => {
    const appointment = await loadAppointment(appointmentId);

    if (!appointment) {
        return false;
    }

    const lines = ['Hi ' + appointment.customer.name + ',', 'Your appointment has been cancelled.'];
    const extra = [];

    if (appointment.cancelReason) {
        extra.push('Reason: ' + appointment.cancelReason);
    }

    if (appointment.paymentStatus === 'paid') {
        extra.push('You have already paid for this appointment. The salon will contact you about the refund.');
    }

    const allLines = lines.concat(buildDetails(appointment), extra);

    return sendEmail(appointment.customer.email, 'Appointment cancelled', allLines);
};

const sendReminderEmail = async (appointmentId) => {
    const appointment = await loadAppointment(appointmentId);

    if (!appointment) {
        return false;
    }

    const lines = ['Hi ' + appointment.customer.name + ',', 'This is a reminder about your upcoming appointment.'];
    const allLines = lines.concat(buildDetails(appointment), ['See you soon!']);

    return sendEmail(appointment.customer.email, 'Appointment reminder', allLines);
};

module.exports = {
    sendConfirmationEmail,
    sendCancellationEmail,
    sendReminderEmail
};
