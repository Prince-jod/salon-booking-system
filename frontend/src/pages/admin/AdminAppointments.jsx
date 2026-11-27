import { useEffect, useState } from 'react';
import api from '../../api/axios';
import Loader from '../../components/Loader';
import ErrorMessage from '../../components/ErrorMessage';
import SuccessMessage from '../../components/SuccessMessage';
import StatusBadge from '../../components/StatusBadge';
import { formatDate, formatTime, formatPrice, getErrorMessage } from '../../utils/format';

function AdminAppointments() {
  const [appointments, setAppointments] = useState([]);
  const [status, setStatus] = useState('');
  const [date, setDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function loadAppointments() {
    try {
      const params = {};

      if (status) {
        params.status = status;
      }

      if (date) {
        params.date = date;
      }

      const response = await api.get('/appointments', { params: params });
      setAppointments(response.data.appointments);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  // Load again whenever a filter changes
  useEffect(() => {
    loadAppointments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, date]);

  // action is 'confirm', 'complete' or 'cancel'
  async function handleAction(appointmentId, action) {
    if (action === 'cancel') {
      const sure = window.confirm('Cancel this appointment?');

      if (!sure) {
        return;
      }
    }

    setError('');
    setMessage('');

    try {
      await api.put('/appointments/' + appointmentId + '/' + action, {});
      setMessage('Appointment ' + action + ' done.');
      loadAppointments();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  if (loading) {
    return <Loader />;
  }

  return (
    <div>
      <h1 className="page-title left">Appointments</h1>
      <ErrorMessage message={error} />
      <SuccessMessage message={message} />

      <div className="card filter-row">
        <div>
          <label htmlFor="status">Status</label>
          <select id="status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        <div>
          <label htmlFor="date">Date</label>
          <input id="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>

        <button className="btn btn-outline" onClick={() => { setStatus(''); setDate(''); }}>Clear filters</button>
      </div>

      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Customer</th>
              <th>Service</th>
              <th>Stylist</th>
              <th>When</th>
              <th>Price</th>
              <th>Status</th>
              <th>Payment</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {appointments.length === 0 && (
              <tr><td colSpan="9" className="muted">No appointments found.</td></tr>
            )}
            {appointments.map((appointment) => (
              <tr key={appointment.id}>
                <td>{appointment.id}</td>
                <td>{appointment.customer.name}<br /><span className="small muted">{appointment.customer.email}</span></td>
                <td>{appointment.service.name}</td>
                <td>{appointment.staff.User.name}</td>
                <td>{formatDate(appointment.appointmentDate)}<br />{formatTime(appointment.startTime)} - {formatTime(appointment.endTime)}</td>
                <td>{formatPrice(appointment.price)}</td>
                <td><StatusBadge status={appointment.status} /></td>
                <td><StatusBadge status={appointment.paymentStatus} /></td>
                <td>
                  <div className="button-row">
                    {appointment.status === 'pending' && (
                      <button className="btn btn-small" onClick={() => handleAction(appointment.id, 'confirm')}>Confirm</button>
                    )}
                    {appointment.status === 'confirmed' && (
                      <button className="btn btn-small" onClick={() => handleAction(appointment.id, 'complete')}>Complete</button>
                    )}
                    {(appointment.status === 'pending' || appointment.status === 'confirmed') && (
                      <button className="btn btn-small btn-danger" onClick={() => handleAction(appointment.id, 'cancel')}>Cancel</button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default AdminAppointments;
