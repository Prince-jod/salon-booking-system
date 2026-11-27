// Small helper functions used in many pages

function pad(number) {
  if (number < 10) {
    return '0' + number;
  }
  return String(number);
}

// "14:30:00" -> "2:30 PM"
export function formatTime(time) {
  if (!time) {
    return '';
  }

  const parts = time.split(':');
  let hours = Number(parts[0]);
  const minutes = parts[1];
  let ampm = 'AM';

  if (hours >= 12) {
    ampm = 'PM';
  }

  if (hours > 12) {
    hours = hours - 12;
  }

  if (hours === 0) {
    hours = 12;
  }

  return hours + ':' + minutes + ' ' + ampm;
}

// "2026-11-18" -> "Wed, 18 Nov 2026"
export function formatDate(dateString) {
  if (!dateString) {
    return '';
  }

  const parts = dateString.split('-');
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));

  return date.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

// 500 -> "₹500"
export function formatPrice(price) {
  return '₹' + Number(price).toLocaleString('en-IN');
}

// Today as "YYYY-MM-DD" (used as the minimum value of date inputs)
export function todayString() {
  const now = new Date();
  return now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate());
}

// Gets the message sent by the backend, or a default message
export function getErrorMessage(error) {
  if (error.response && error.response.data && error.response.data.message) {
    return error.response.data.message;
  }

  if (error.message === 'Network Error') {
    return 'Cannot reach the server. Is the backend running?';
  }

  return error.message || 'Something went wrong';
}

export const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
