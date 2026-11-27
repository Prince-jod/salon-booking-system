// Small helper functions for dates and times.
// Used by the availability and appointment controllers.

// Adds a leading zero: 5 -> "05"
function pad(number) {
    if (number < 10) {
        return '0' + number;
    }
    return String(number);
}

// "10:30" or "10:30:00" -> 630 (minutes after midnight)
function timeToMinutes(time) {
    const parts = time.split(':');
    const hours = Number(parts[0]);
    const minutes = Number(parts[1]);
    return hours * 60 + minutes;
}

// 630 -> "10:30"
function minutesToTime(totalMinutes) {
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return pad(hours) + ':' + pad(minutes);
}

// Checks format HH:MM (24 hour), example "09:30"
function isValidTime(time) {
    if (typeof time !== 'string') {
        return false;
    }
    const pattern = /^([01]\d|2[0-3]):[0-5]\d$/;
    return pattern.test(time);
}

// Checks format YYYY-MM-DD and that the date really exists
function isValidDate(dateString) {
    if (typeof dateString !== 'string') {
        return false;
    }

    const pattern = /^\d{4}-\d{2}-\d{2}$/;
    if (!pattern.test(dateString)) {
        return false;
    }

    const parts = dateString.split('-');
    const year = Number(parts[0]);
    const month = Number(parts[1]);
    const day = Number(parts[2]);

    const date = new Date(year, month - 1, day);

    // "2026-02-31" becomes 3 March, so the day will not match
    if (date.getFullYear() !== year ||
        date.getMonth() !== month - 1 ||
        date.getDate() !== day) {
        return false;
    }

    return true;
}

// "2026-11-20" -> 0 (Sunday) ... 6 (Saturday)
function getDayOfWeek(dateString) {
    const parts = dateString.split('-');
    const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    return date.getDay();
}

// "2026-11-20" + 630 minutes -> a JavaScript Date for 20 Nov 2026, 10:30
function makeDateTime(dateString, totalMinutes) {
    const parts = dateString.split('-');
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    return new Date(
        Number(parts[0]),
        Number(parts[1]) - 1,
        Number(parts[2]),
        hours,
        minutes
    );
}

// true if the given date and start time (in minutes) is already over
function isInPast(dateString, startMinutes) {
    const appointmentTime = makeDateTime(dateString, startMinutes);
    const now = new Date();

    return appointmentTime <= now;
}

// JavaScript Date -> "2026-11-20"
function formatDate(date) {
    const month = date.getMonth() + 1;
    return date.getFullYear() + '-' + pad(month) + '-' + pad(date.getDate());
}

module.exports = {
    timeToMinutes,
    minutesToTime,
    isValidTime,
    isValidDate,
    getDayOfWeek,
    makeDateTime,
    isInPast,
    formatDate
};
