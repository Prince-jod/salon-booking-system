import { useEffect, useState } from 'react';
import api from '../../api/axios';
import Loader from '../../components/Loader';
import ErrorMessage from '../../components/ErrorMessage';
import SuccessMessage from '../../components/SuccessMessage';
import { dayNames, formatTime, getErrorMessage } from '../../utils/format';

function AdminAvailability() {
  const [staff, setStaff] = useState([]);
  const [staffId, setStaffId] = useState('');
  const [availability, setAvailability] = useState([]);

  const [dayOfWeek, setDayOfWeek] = useState('1');
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('18:00');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    async function loadStaff() {
      try {
        const response = await api.get('/admin/staff');
        setStaff(response.data.staff);
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    }

    loadStaff();
  }, []);

  async function loadAvailability(id) {
    try {
      const response = await api.get('/staff/' + id + '/availability');
      setAvailability(response.data.availability);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  function handleStaffChange(event) {
    const id = event.target.value;

    setStaffId(id);
    setAvailability([]);
    setError('');
    setMessage('');

    if (id) {
      loadAvailability(id);
    }
  }

  async function handleAdd(event) {
    event.preventDefault();
    setError('');
    setMessage('');

    try {
      await api.post('/staff/' + staffId + '/availability', {
        dayOfWeek: Number(dayOfWeek),
        startTime: startTime,
        endTime: endTime,
      });
      setMessage('Working hours added.');
      loadAvailability(staffId);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function handleDelete(availabilityId) {
    setError('');
    setMessage('');

    try {
      await api.delete('/staff/' + staffId + '/availability/' + availabilityId);
      setMessage('Working hours removed.');
      loadAvailability(staffId);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  if (loading) {
    return <Loader />;
  }

  return (
    <div>
      <h1 className="page-title left">Staff Availability</h1>
      <ErrorMessage message={error} />
      <SuccessMessage message={message} />

      <div className="card">
        <label htmlFor="choose-a-staff-member">Choose a staff member</label>
        <select id="choose-a-staff-member" value={staffId} onChange={handleStaffChange}>
          <option value="">Select staff</option>
          {staff.map((member) => (
            <option key={member.id} value={member.id}>{member.User.name} - {member.specialization}</option>
          ))}
        </select>
      </div>

      {staffId && (
        <div className="grid grid-2 top-space">
          <div className="card">
            <h3>Add working hours</h3>

            <form onSubmit={handleAdd}>
              <label htmlFor="day">Day</label>
              <select id="day" value={dayOfWeek} onChange={(e) => setDayOfWeek(e.target.value)}>
                {dayNames.map((name, index) => (
                  <option key={name} value={index}>{name}</option>
                ))}
              </select>

              <label htmlFor="from">From</label>
              <input id="from" type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} required />

              <label htmlFor="to">To</label>
              <input id="to" type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} required />

              <button className="btn" type="submit">Add</button>
            </form>
          </div>

          <div className="card">
            <h3>Weekly schedule</h3>
            {availability.length === 0 && <p className="muted">No working hours added yet.</p>}
            {availability.map((row) => (
              <div className="list-row" key={row.id}>
                <span>{dayNames[row.dayOfWeek]}: {formatTime(row.startTime)} - {formatTime(row.endTime)}</span>
                <button className="btn btn-small btn-danger" onClick={() => handleDelete(row.id)}>Delete</button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminAvailability;
