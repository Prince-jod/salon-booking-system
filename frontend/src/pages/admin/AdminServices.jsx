import { useEffect, useState } from 'react';
import api from '../../api/axios';
import Loader from '../../components/Loader';
import ErrorMessage from '../../components/ErrorMessage';
import SuccessMessage from '../../components/SuccessMessage';
import { formatPrice, getErrorMessage } from '../../utils/format';

const emptyForm = {
  name: '',
  description: '',
  price: '',
  duration: '',
};

function AdminServices() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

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

  useEffect(() => {
    loadServices();
  }, []);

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

  function openEditForm(service) {
    setEditingId(service.id);
    setForm({
      name: service.name,
      description: service.description || '',
      price: String(service.price),
      duration: String(service.duration),
    });
    setShowForm(true);
    setError('');
    setMessage('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setMessage('');

    const data = {
      name: form.name,
      description: form.description,
      price: Number(form.price),
      duration: Number(form.duration),
    };

    try {
      if (editingId === null) {
        await api.post('/services', data);
        setMessage('Service added.');
      } else {
        await api.put('/services/' + editingId, data);
        setMessage('Service updated.');
      }

      setShowForm(false);
      loadServices();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function handleDelete(service) {
    const sure = window.confirm('Remove "' + service.name + '"? Old appointments will keep their details.');

    if (!sure) {
      return;
    }

    setError('');
    setMessage('');

    try {
      await api.delete('/services/' + service.id);
      setMessage('Service removed.');
      loadServices();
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
        <h1 className="page-title left">Services</h1>
        <button className="btn" onClick={openAddForm}>+ Add service</button>
      </div>

      <ErrorMessage message={error} />
      <SuccessMessage message={message} />

      {showForm && (
        <form className="card" onSubmit={handleSubmit}>
          <h3>{editingId === null ? 'Add service' : 'Edit service'}</h3>

          <div className="form-grid">
            <div>
              <label htmlFor="name">Name</label>
              <input id="name" name="name" value={form.name} onChange={handleChange} required />
            </div>

            <div>
              <label htmlFor="price">Price (₹)</label>
              <input id="price" name="price" type="number" min="1" value={form.price} onChange={handleChange} required />
            </div>

            <div>
              <label htmlFor="duration-minutes">Duration (minutes)</label>
              <input id="duration-minutes" name="duration" type="number" min="5" value={form.duration} onChange={handleChange} required />
            </div>
          </div>

          <label htmlFor="description">Description</label>
          <textarea id="description" name="description" rows="2" value={form.description} onChange={handleChange}></textarea>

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
              <th>Description</th>
              <th>Price</th>
              <th>Duration</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {services.length === 0 && (
              <tr><td colSpan="5" className="muted">No services yet.</td></tr>
            )}
            {services.map((service) => (
              <tr key={service.id}>
                <td>{service.name}</td>
                <td>{service.description}</td>
                <td>{formatPrice(service.price)}</td>
                <td>{service.duration} min</td>
                <td>
                  <div className="button-row">
                    <button className="btn btn-small btn-outline" onClick={() => openEditForm(service)}>Edit</button>
                    <button className="btn btn-small btn-danger" onClick={() => handleDelete(service)}>Delete</button>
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

export default AdminServices;
