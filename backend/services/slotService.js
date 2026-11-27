const { StaffAvailability, Appointment } = require('../models/associations');
const { timeToMinutes, getDayOfWeek } = require('../utils/timeHelpers');

// Checks if a staff member is free for the given time range.
// Used when booking and when rescheduling.
//
// excludeAppointmentId: when rescheduling, the appointment being moved
// must not be compared with itself, so we skip it.
//
// Returns { ok: true } or { ok: false, message: '...' }
const checkSlot = async (staffId, dateString, startMinutes, endMinutes, transaction, excludeAppointmentId) => {

    // 1. Staff must work on this day, and the whole appointment
    //    must fit inside one working time range
    const dayOfWeek = getDayOfWeek(dateString);

    const workingTimes = await StaffAvailability.findAll({
        where: {
            staffId: staffId,
            dayOfWeek: dayOfWeek
        },
        transaction
    });

    if (workingTimes.length === 0) {
        return { ok: false, message: 'Staff does not work on this day' };
    }

    let insideWorkingHours = false;

    for (let i = 0; i < workingTimes.length; i++) {
        const workStart = timeToMinutes(workingTimes[i].startTime);
        const workEnd = timeToMinutes(workingTimes[i].endTime);

        if (startMinutes >= workStart && endMinutes <= workEnd) {
            insideWorkingHours = true;
        }
    }

    if (!insideWorkingHours) {
        return { ok: false, message: 'Selected time is outside staff working hours' };
    }

    // 2. Check overlap with existing pending/confirmed appointments.
    //    Cancelled and completed appointments do not block the time.
    const bookedAppointments = await Appointment.findAll({
        where: {
            staffId: staffId,
            appointmentDate: dateString,
            status: ['pending', 'confirmed']
        },
        transaction
    });

    for (let i = 0; i < bookedAppointments.length; i++) {
        const booked = bookedAppointments[i];

        if (excludeAppointmentId && booked.id === Number(excludeAppointmentId)) {
            continue;
        }

        const bookedStart = timeToMinutes(booked.startTime);
        const bookedEnd = timeToMinutes(booked.endTime);

        // Two time ranges overlap when each one starts before the other ends
        if (startMinutes < bookedEnd && endMinutes > bookedStart) {
            return { ok: false, message: 'This time slot is already booked' };
        }
    }

    return { ok: true };
};

module.exports = { checkSlot };
