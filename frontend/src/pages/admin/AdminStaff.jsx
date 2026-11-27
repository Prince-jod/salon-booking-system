import { useEffect, useState } from 'react';
import api from '../../api/axios';
import Loader from '../../components/Loader';
import ErrorMessage from '../../components/ErrorMessage';
import SuccessMessage from '../../components/SuccessMessage';
import StatusBadge from '../../components/StatusBadge';
import { getErrorMessage } from '../../utils/format';

const emptyForm = {
  name: '',
  email: '',
  phone: '',
  password: '',
  specialization: '',
  experience: '0',
  bio: '',
};

function AdminStaff() {
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null); // null = adding a new staff member
  const [form, setForm] = useState(emptyForm);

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

  useEffect(() => {
    loadStaff();
  }, []);

  // Updates one field of the form
  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  function openAddForm() {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
    setError('');
    setMessage('');
  }

  function openEditForm(member) {
    setEditingId(member.id);
    setForm({
      name: member.User.name,
      email: member.User.email,
      phone: member.User.phone || '',
      password: '',
      specialization: member.specialization,
      experience: String(member.experience),
      bio: member.bio || '',
    });
    setShowForm(true);
    setError('');
    setMessage('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setMessage('');

    try {
      if (editingId === null) {
        await api.post('/staff', {
          name: form.name,
          email: form.email,
          phone: form.phone,
          password: form.password,
          specialization: form.specialization,
          experience: Number(form.experience),
          bio: form.bio,
        });
        setMessage('Staff member added.');
      } else {
        await api.put('/staff/' + editingId, {
          name: form.name,
          specialization: form.specialization,
          experience: Number(form.experience),
          bio: form.bio,
        });
        setMessage('Staff member updated.');
      }

      setShowForm(false);
      loadStaff();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function toggleActive(member) {
    setError('');
    setMessage('');

    try {
      if (member.isAvailable) {
        await api.delete('/staff/' + member.id);
        setMessage('Staff member deactivated.');
      } else {
        await api.put('/staff/' + member.id, { isAvailable: true });
        setMessage('Staff member activated.');
      }

      loadStaff();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  if (loading) {
    return <Loader />;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title left">Staff</h1>
        <button className="btn" onClick={openAddForm}>+ Add staff</button>
      </div>

      <ErrorMessage message={error} />
      <SuccessMessage message={message} />

      {showForm && (
        <form className="card" onSubmit={handleSubmit}>
          <h3>{editingId === null ? 'Add staff member' : 'Edit staff member'}</h3>

          <div className="form-grid">
            <div>
              <label htmlFor="name">Name</label>
              <input id="name" name="name" value={form.name} onChange={handleChange} required />
            </div>

            <div>
              <label htmlFor="specialization">Specialization</label>
              <input id="specialization" name="specialization" value={form.specialization} onChange={handleChange} required />
            </div>

            <div>
              <label htmlFor="email">Email</label>
              <input id="email" name="email" type="email" value={form.email} onChange={handleChange} required disabled={editingId !== null} />
            </div>

            <div>
              <label htmlFor="experience-years">Experience (years)</label>
              <input id="experience-years" name="experience" type="number" min="0" value={form.experience} onChange={handleChange} />
            </div>

            {editingId === null && (
              <>
                <div>
                  <label htmlFor="phone">Phone</label>
                  <input id="phone" name="phone" value={form.phone} onChange={handleChange} />
                </div>

                <div>
                  <label htmlFor="password-staff-login">Password (staff login)</label>
                  <input id="password-staff-login" name="password" type="password" value={form.password} onChange={handleChange} required />
                </div>
              </>
            )}
          </div>

          <label htmlFor="bio">Bio</label>
          <textarea id="bio" name="bio" rows="2" value={form.bio} onChange={handleChange}></textarea>

          <div className="button-row">
            <button className="btn" type="submit">Save</button>
            <button className="btn btn-outline" type="button" onClick={() => setShowForm(false)}>Cancel</button>
          </div>
        </form>
      )}

      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Specialization</th>
              <th>Experience</th>
              <th>Services</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {staff.length === 0 && (
              <tr><td colSpan="7" className="muted">No staff yet.</td></tr>
            )}
            {staff.map((member) => (
              <tr key={member.id}>
                <td>{member.User.name}</td>
                <td>{member.User.email}</td>
                <td>{member.specialization}</td>
                <td>{member.experience} yrs</td>
                <td>{member.services.map((service) => service.name).join(', ') || '-'}</td>
                <td><StatusBadge status={member.isAvailable ? 'active' : 'inactive'} /></td>
                <td>
                  <div className="button-row">
                    <button className="btn btn-small btn-outline" onClick={() => openEditForm(member)}>Edit</button>
                    <button
                      className={member.isAvailable ? 'btn btn-small btn-danger' : 'btn btn-small'}
                      onClick={() => toggleActive(member)}
                    >
                      {member.isAvailable ? 'Deactivate' : 'Activate'}
                    </button>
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

export default AdminStaff;
