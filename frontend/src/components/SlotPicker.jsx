import { useEffect, useState } from 'react';
import api from '../api/axios';
import Loader from './Loader';
import ErrorMessage from './ErrorMessage';
import { formatTime, getErrorMessage } from '../utils/format';

// Shows the free time slots of a staff member for a service and date.
// Used on the booking page and when rescheduling.
//
// props:
//   staffId, serviceId, date  -> what to look up
//   selectedTime              -> the slot the user picked ("10:00")
//   onSelect(time)            -> called when the user clicks a slot
function SlotPicker({ staffId, serviceId, date, selectedTime, onSelect }) {
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!staffId || !serviceId || !date) {
      setSlots([]);
      return;
    }

    async function loadSlots() {
      setLoading(true);
      setError('');

      try {
        const response = await api.get('/appointments/slots', {
          params: { staffId: staffId, serviceId: serviceId, date: date },
        });
        setSlots(response.data.slots);
      } catch (err) {
        setSlots([]);
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    }

    loadSlots();
  }, [staffId, serviceId, date]);

  if (!staffId || !serviceId || !date) {
    return null;
  }

  if (loading) {
    return <Loader text="Finding free slots..." />;
  }

  if (error) {
    return <ErrorMessage message={error} />;
  }

  if (slots.length === 0) {
    return <p className="muted">No free slots on this date. Please try another date.</p>;
  }

  return (
    <div className="slot-grid">
      {slots.map((slot) => (
        <button
          type="button"
          key={slot.startTime}
          className={selectedTime === slot.startTime ? 'slot selected' : 'slot'}
          onClick={() => onSelect(slot.startTime)}
        >
          {formatTime(slot.startTime)}
        </button>
      ))}
    </div>
  );
}

export default SlotPicker;
