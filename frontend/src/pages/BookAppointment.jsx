import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import SlotPicker from '../components/SlotPicker';
import { payForAppointment } from '../utils/payment';
import { formatPrice, formatTime, formatDate, getErrorMessage, todayString } from '../utils/format';

function BookAppointment() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  // Values can come from the link, example: /book?serviceId=1&staffId=2
  const [serviceId, setServiceId] = useState(searchParams.get('serviceId') || '');
  const [staffId, setStaffId] = useState(searchParams.get('staffId') || '');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [notes, setNotes] = useState('');

  const [services, setServices] = useState([]);
  const [staffList, setStaffList] = useState([]);

  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(false);
  const [error, setError] = useState('');

  const selectedService = services.find((service) => String(service.id) === String(serviceId));

  // Load all services once
  useEffect(() => {
    async function loadServices() {
      try {
        const response = await api.get('/services');
        setServices(response.data.services);
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    }

    loadServices();
  }, []);

  // Load staff again whenever the service changes
  useEffect(() => {
    if (!serviceId) {
      setStaffList([]);
      return;
    }

    async function loadStaff() {
      try {
        const response = await api.get('/services/' + serviceId + '/staff');
        setStaffList(response.data.staff);

        // If the chosen staff does not provide this service, clear the choice
        const found = response.data.staff.find((member) => String(member.id) === String(staffId));
        if (!found) {
          setStaffId('');
        }
      } catch (err) {
        setStaffList([]);
        setError(getErrorMessage(err));
      }
    }

    loadStaff();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serviceId]);

  function handleServiceChange(event) {
    setServiceId(event.target.value);
    setTime('');
  }

  function handleStaffChange(event) {
    setStaffId(event.target.value);
    setTime('');
  }

  function handleDateChange(event) {
    setDate(event.target.value);
    setTime('');
  }

  async function handleBook() {
    setError('');

    if (user.role !== 'customer') {
      setError('Only customer accounts can book appointments.');
      return;
    }

    if (!serviceId || !staffId || !date || !time) {
      setError('Please choose a service, stylist, date and time.');
      return;
    }

    setBooking(true);
    let appointmentId = null;

    try {
      // Step 1: create the appointment (status: pending)
      const response = await api.post('/appointments', {
        serviceId: Number(serviceId),
        staffId: Number(staffId),
        appointmentDate: date,
        startTime: time,
        notes: notes,
      });

      appointmentId = response.data.appointment.id;

      // Step 2: pay for it
      const result = await payForAppointment(appointmentId, user);

      if (result === 'paid') {
        navigate('/appointments/' + appointmentId, { state: { justPaid: true } });
      } else {
        // The customer closed the payment popup
        navigate('/appointments/' + appointmentId, { state: { payLater: true } });
      }
    } catch (err) {
      if (appointmentId) {
        // The appointment was created but payment failed.
        // Send the user to the appointment page, where they can pay again.
        navigate('/appointments/' + appointmentId, {
          state: { payError: getErrorMessage(err) },
        });
      } else {
        setError(getErrorMessage(err));
      }
    } finally {
      setBooking(false);
    }
  }

  if (loading) {
    return <Loader />;
  }

  return (
    <div className="container narrow-wide section">
      <h1 className="page-title">Book an appointment</h1>
      <ErrorMessage message={error} />

      <div className="card">
        <label htmlFor="1-service">1. Service</label>
        <select id="1-service" value={serviceId} onChange={handleServiceChange}>
          <option value="">Select a service</option>
          {services.map((service) => (
            <option key={service.id} value={service.id}>
              {service.name} - {formatPrice(service.price)} ({service.duration} min)
            </option>
          ))}
        </select>

        <label htmlFor="2-stylist">2. Stylist</label>
        <select id="2-stylist" value={staffId} onChange={handleStaffChange} disabled={!serviceId}>
          <option value="">{serviceId ? 'Select a stylist' : 'Choose a service first'}</option>
          {staffList.map((member) => (
            <option key={member.id} value={member.id}>
              {member.User.name} - {member.specialization}
            </option>
          ))}
        </select>
        {serviceId && staffList.length === 0 && (
          <p className="muted">No stylist is available for this service right now.</p>
        )}

        <label htmlFor="3-date">3. Date</label>
        <input id="3-date" type="date" min={todayString()} value={date} onChange={handleDateChange} />

        {staffId && date && (
          <>
            <p className="field-label">4. Time</p>
            <SlotPicker
              staffId={staffId}
              serviceId={serviceId}
              date={date}
              selectedTime={time}
              onSelect={setTime}
            />
          </>
        )}

        <label htmlFor="notes-optional">Notes (optional)</label>
        <textarea id="notes-optional"
          rows="3"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Anything we should know?"
        ></textarea>

        {selectedService && time && (
          <div className="summary">
            <p><strong>{selectedService.name}</strong></p>
            <p>{formatDate(date)} at {formatTime(time)}</p>
            <p className="price">Total: {formatPrice(selectedService.price)}</p>
          </div>
        )}

        <button className="btn btn-full" onClick={handleBook} disabled={booking}>
          {booking ? 'Please wait...' : 'Book & pay'}
        </button>
      </div>
    </div>
  );
}

export default BookAppointment;
