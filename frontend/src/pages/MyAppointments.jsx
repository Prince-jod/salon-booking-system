import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import SuccessMessage from '../components/SuccessMessage';
import StatusBadge from '../components/StatusBadge';
import { payForAppointment } from '../utils/payment';
import { formatDate, formatTime, formatPrice, getErrorMessage } from '../utils/format';

function MyAppointments() {
  const { user } = useAuth();

  const [appointments, setAppointments] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function loadAppointments() {
    try {
      const response = await api.get('/appointments/my');
      setAppointments(response.data.appointments);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAppointments();
  }, []);

  async function handleCancel(appointmentId) {
    const sure = window.confirm('Do you really want to cancel this appointment?');

    if (!sure) {
      return;
    }

    setError('');
    setMessage('');

    try {
      await api.put('/appointments/' + appointmentId + '/cancel', {});
      setMessage('Appointment cancelled.');
      loadAppointments();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function handlePay(appointmentId) {
    setError('');
    setMessage('');

    try {
      const result = await payForAppointment(appointmentId, user);

      if (result === 'paid') {
        setMessage('Payment successful. Your appointment is confirmed.');
      }

      loadAppointments();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  if (loading) {
    return <Loader />;
  }

  const filters = ['all', 'pending', 'confirmed', 'completed', 'cancelled'];

  let visibleAppointments = appointments;
  if (filter !== 'all') {
    visibleAppointments = appointments.filter((appointment) => appointment.status === filter);
  }

  return (
    <div className="container section">
      <h1 className="page-title">My Appointments</h1>
      <ErrorMessage message={error} />
      <SuccessMessage message={message} />

      <div className="tabs">
        {filters.map((name) => (
          <button
            key={name}
            className={filter === name ? 'tab active' : 'tab'}
            onClick={() => setFilter(name)}
          >
            {name}
          </button>
        ))}
      </div>

      {visibleAppointments.length === 0 && (
        <div className="card center">
          <p className="muted">No appointments here yet.</p>
          <Link to="/services" className="btn btn-small">Book your first appointment</Link>
        </div>
      )}

      {visibleAppointments.map((appointment) => (
        <div className="card appointment-card" key={appointment.id}>
          <div className="appointment-info">
            <h3>{appointment.service.name}</h3>
            <p>with {appointment.staff.User.name}</p>
            <p>{formatDate(appointment.appointmentDate)} · {formatTime(appointment.startTime)} - {formatTime(appointment.endTime)}</p>
            <p className="price">{formatPrice(appointment.price)}</p>
          </div>

          <div className="appointment-side">
            <div>
              <StatusBadge status={appointment.status} /> <StatusBadge status={appointment.paymentStatus} />
            </div>

            <div className="button-row">
              <Link to={'/appointments/' + appointment.id} className="btn btn-small btn-outline">View</Link>

              {appointment.status === 'pending' && appointment.paymentStatus === 'unpaid' && (
                <button className="btn btn-small" onClick={() => handlePay(appointment.id)}>Pay now</button>
              )}

              {(appointment.status === 'pending' || appointment.status === 'confirmed') && (
                <button className="btn btn-small btn-danger" onClick={() => handleCancel(appointment.id)}>Cancel</button>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default MyAppointments;
