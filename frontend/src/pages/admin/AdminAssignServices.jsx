import { useEffect, useState } from 'react';
import api from '../../api/axios';
import Loader from '../../components/Loader';
import ErrorMessage from '../../components/ErrorMessage';
import SuccessMessage from '../../components/SuccessMessage';
import { getErrorMessage } from '../../utils/format';

function AdminAssignServices() {
  const [staff, setStaff] = useState([]);
  const [services, setServices] = useState([]);
  const [staffId, setStaffId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function loadData() {
    try {
      const staffResponse = await api.get('/admin/staff');
      const serviceResponse = await api.get('/services');

      setStaff(staffResponse.data.staff);
      setServices(serviceResponse.data.services);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleAssign(serviceId) {
    setError('');
    setMessage('');

    try {
      await api.post('/staff/' + staffId + '/services', { serviceId: serviceId });
      setMessage('Service assigned.');
      loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function handleRemove(serviceId) {
    setError('');
    setMessage('');

    try {
      await api.delete('/staff/' + staffId + '/services/' + serviceId);
      setMessage('Service removed from this staff member.');
      loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  if (loading) {
    return <Loader />;
  }

  const selectedStaff = staff.find((member) => String(member.id) === String(staffId));

  let assigned = [];
  let notAssigned = [];

  if (selectedStaff) {
    const assignedIds = selectedStaff.services.map((service) => service.id);

    assigned = services.filter((service) => assignedIds.includes(service.id));
    notAssigned = services.filter((service) => !assignedIds.includes(service.id));
  }

  return (
    <div>
      <h1 className="page-title left">Assign Services to Staff</h1>
      <ErrorMessage message={error} />
      <SuccessMessage message={message} />

      <div className="card">
        <label htmlFor="choose-a-staff-member">Choose a staff member</label>
        <select id="choose-a-staff-member" value={staffId} onChange={(e) => setStaffId(e.target.value)}>
          <option value="">Select staff</option>
          {staff.map((member) => (
            <option key={member.id} value={member.id}>{member.User.name} - {member.specialization}</option>
          ))}
        </select>
      </div>

      {selectedStaff && (
        <div className="grid grid-2 top-space">
          <div className="card">
            <h3>Services they provide</h3>
            {assigned.length === 0 && <p className="muted">None yet.</p>}
            {assigned.map((service) => (
              <div className="list-row" key={service.id}>
                <span>{service.name}</span>
                <button className="btn btn-small btn-danger" onClick={() => handleRemove(service.id)}>Remove</button>
              </div>
            ))}
          </div>

          <div className="card">
            <h3>Available to assign</h3>
            {notAssigned.length === 0 && <p className="muted">All services are assigned.</p>}
            {notAssigned.map((service) => (
              <div className="list-row" key={service.id}>
                <span>{service.name}</span>
                <button className="btn btn-small" onClick={() => handleAssign(service.id)}>Assign</button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminAssignServices;
