import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import SuccessMessage from '../components/SuccessMessage';
import StatusBadge from '../components/StatusBadge';
import SlotPicker from '../components/SlotPicker';
import { payForAppointment } from '../utils/payment';
import { formatDate, formatTime, formatPrice, getErrorMessage, todayString } from '../utils/format';

function AppointmentDetails() {
  const { id } = useParams();
  const location = useLocation();
  const { user } = useAuth();

  const [appointment, setAppointment] = useState(null);
  const [hasReview, setHasReview] = useState(false);
  const [loading, setLoading] = useState(true);

  // Messages. They can also arrive from the booking page through location.state
  const [error, setError] = useState(location.state && location.state.payError ? location.state.payError : '');
  const [message, setMessage] = useState(location.state && location.state.justPaid ? 'Payment successful! Your appointment is confirmed.' : '');

  // Cancel form
  const [showCancel, setShowCancel] = useState(false);
  const [reason, setReason] = useState('');

  // Reschedule form
  const [showReschedule, setShowReschedule] = useState(false);
  const [newDate, setNewDate] = useState('');
  const [newTime, setNewTime] = useState('');

  async function loadAppointment() {
    try {
      const response = await api.get('/appointments/' + id);
      setAppointment(response.data.appointment);

      // For completed appointments, check if a review exists already
      if (response.data.appointment.status === 'completed' && user.role === 'customer') {
        const reviewResponse = await api.get('/reviews/my');
        const found = reviewResponse.data.reviews.find(
          (review) => review.appointmentId === response.data.appointment.id
        );
        setHasReview(found !== undefined);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAppointment();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function handlePay() {
    setError('');
    setMessage('');

    try {
      const result = await payForAppointment(appointment.id, user);

      if (result === 'paid') {
        setMessage('Payment successful! Your appointment is confirmed.');
        loadAppointment();
      }
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function handleCancel(event) {
    event.preventDefault();
    setError('');
    setMessage('');

    try {
      await api.put('/appointments/' + appointment.id + '/cancel', { reason: reason });
      setMessage('Appointment cancelled.');
      setShowCancel(false);
      loadAppointment();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function handleReschedule(event) {
    event.preventDefault();
    setError('');
    setMessage('');

    if (!newDate || !newTime) {
      setError('Please choose a new date and time.');
      return;
    }

    try {
      await api.put('/appointments/' + appointment.id + '/reschedule', {
        appointmentDate: newDate,
        startTime: newTime,
      });
      setMessage('Appointment rescheduled.');
      setShowReschedule(false);
      setNewDate('');
      setNewTime('');
      loadAppointment();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  if (loading) {
    return <Loader />;
  }

  if (!appointment) {
    return (
      <div className="container section">
        <ErrorMessage message={error || 'Appointment not found'} />
        <Link to="/my-appointments">← Back to my appointments</Link>
      </div>
    );
  }

  const canChange = appointment.status === 'pending' || appointment.status === 'confirmed';
  const needsPayment = appointment.status === 'pending' && appointment.paymentStatus === 'unpaid';

  return (
    <div className="container narrow-wide section">
      <Link to="/my-appointments">← Back to my appointments</Link>

      <h1 className="page-title left top-space">Appointment #{appointment.id}</h1>
      <ErrorMessage message={error} />
      <SuccessMessage message={message} />

      <div className="card">
        <div className="detail-row"><span>Service</span><strong>{appointment.service.name}</strong></div>
        <div className="detail-row"><span>Stylist</span><strong>{appointment.staff.User.name}</strong></div>
        <div className="detail-row"><span>Date</span><strong>{formatDate(appointment.appointmentDate)}</strong></div>
        <div className="detail-row">
          <span>Time</span>
          <strong>{formatTime(appointment.startTime)} - {formatTime(appointment.endTime)}</strong>
        </div>
        <div className="detail-row"><span>Price</span><strong>{formatPrice(appointment.price)}</strong></div>
        <div className="detail-row"><span>Status</span><StatusBadge status={appointment.status} /></div>
        <div className="detail-row"><span>Payment</span><StatusBadge status={appointment.paymentStatus} /></div>
        {appointment.notes && <div className="detail-row"><span>Notes</span><strong>{appointment.notes}</strong></div>}
        {appointment.cancelReason && (
          <div className="detail-row"><span>Cancel reason</span><strong>{appointment.cancelReason}</strong></div>
        )}
      </div>

      {needsPayment && (
        <div className="card top-space">
          <p>Your appointment is not confirmed until you pay.</p>
          <button className="btn" onClick={handlePay}>Pay {formatPrice(appointment.price)} now</button>
        </div>
      )}

      {appointment.status === 'cancelled' && appointment.paymentStatus === 'paid' && (
        <div className="alert alert-info top-space">
          You paid for this appointment. The salon will contact you about the refund.
        </div>
      )}

      {appointment.status === 'completed' && user.role === 'customer' && (
        <div className="card top-space">
          {hasReview ? (
            <p>Thanks for your review!</p>
          ) : (
            <Link to={'/reviews?appointmentId=' + appointment.id} className="btn">Write a review</Link>
          )}
        </div>
      )}

      {canChange && (
        <div className="button-row top-space">
          <button className="btn btn-outline" onClick={() => { setShowReschedule(!showReschedule); setShowCancel(false); }}>
            Reschedule
          </button>
          <button className="btn btn-danger" onClick={() => { setShowCancel(!showCancel); setShowReschedule(false); }}>
            Cancel appointment
          </button>
        </div>
      )}

      {showReschedule && (
        <form className="card top-space" onSubmit={handleReschedule}>
          <h3>Choose a new date and time</h3>

          <label htmlFor="new-date">New date</label>
          <input id="new-date"
            type="date"
            min={todayString()}
            value={newDate}
            onChange={(e) => { setNewDate(e.target.value); setNewTime(''); }}
          />

          <SlotPicker
            staffId={appointment.staff.id}
            serviceId={appointment.service.id}
            date={newDate}
            selectedTime={newTime}
            onSelect={setNewTime}
          />

          <button className="btn top-space" type="submit">Confirm new time</button>
        </form>
      )}

      {showCancel && (
        <form className="card top-space" onSubmit={handleCancel}>
          <h3>Cancel this appointment?</h3>

          <label htmlFor="reason-optional">Reason (optional)</label>
          <input id="reason-optional" type="text" value={reason} onChange={(e) => setReason(e.target.value)} />

          <button className="btn btn-danger" type="submit">Yes, cancel it</button>
        </form>
      )}
    </div>
  );
}

export default AppointmentDetails;
