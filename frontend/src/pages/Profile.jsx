import { useEffect, useState } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import SuccessMessage from '../components/SuccessMessage';
import { getErrorMessage } from '../utils/format';

function Profile() {
  const { updateUser } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    async function loadProfile() {
      try {
        const response = await api.get('/users/profile');
        const user = response.data.user;

        setName(user.name);
        setEmail(user.email);
        setPhone(user.phone || '');
        setRole(user.role);
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setMessage('');
    setSaving(true);

    try {
      const response = await api.put('/users/profile', { name: name, phone: phone });
      updateUser(response.data.user);
      setMessage('Profile updated successfully.');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <Loader />;
  }

  return (
    <div className="container narrow section">
      <div className="card">
        <h2>My Profile</h2>
        <ErrorMessage message={error} />
        <SuccessMessage message={message} />

        <form onSubmit={handleSubmit}>
          <label htmlFor="full-name">Full name</label>
          <input id="full-name" type="text" value={name} onChange={(e) => setName(e.target.value)} required />

          <label htmlFor="email-cannot-be-changed">Email (cannot be changed)</label>
          <input id="email-cannot-be-changed" type="email" value={email} disabled />

          <label htmlFor="phone">Phone</label>
          <input id="phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />

          <label htmlFor="account-type">Account type</label>
          <input id="account-type" type="text" value={role} disabled />

          <button className="btn btn-full" type="submit" disabled={saving}>
            {saving ? 'Saving...' : 'Save changes'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default Profile;
