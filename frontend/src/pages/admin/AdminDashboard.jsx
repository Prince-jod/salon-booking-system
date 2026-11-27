import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import Loader from '../../components/Loader';
import ErrorMessage from '../../components/ErrorMessage';
import { formatPrice, getErrorMessage } from '../../utils/format';

function AdminDashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadDashboard() {
      try {
        const response = await api.get('/admin/dashboard');
        setDashboard(response.data.dashboard);
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, []);

  if (loading) {
    return <Loader />;
  }

  if (!dashboard) {
    return <ErrorMessage message={error || 'Could not load dashboard'} />;
  }

  return (
    <div>
      <h1 className="page-title left">Dashboard</h1>
      <ErrorMessage message={error} />

      <div className="grid grid-4">
        <div className="stat-card"><p>Customers</p><h2>{dashboard.totalCustomers}</h2></div>
        <div className="stat-card"><p>Staff</p><h2>{dashboard.totalStaff}</h2></div>
        <div className="stat-card"><p>Services</p><h2>{dashboard.totalServices}</h2></div>
        <div className="stat-card"><p>Total revenue</p><h2>{formatPrice(dashboard.totalRevenue)}</h2></div>
      </div>

      <h2 className="section-title left">Appointments</h2>
      <div className="grid grid-4">
        <div className="stat-card"><p>Total</p><h2>{dashboard.totalAppointments}</h2></div>
        <div className="stat-card warning"><p>Pending</p><h2>{dashboard.pendingAppointments}</h2></div>
        <div className="stat-card info"><p>Confirmed</p><h2>{dashboard.confirmedAppointments}</h2></div>
        <div className="stat-card success"><p>Completed</p><h2>{dashboard.completedAppointments}</h2></div>
      </div>

      <div className="top-space">
        <Link to="/admin/appointments" className="btn">Manage appointments</Link>
      </div>
    </div>
  );
}

export default AdminDashboard;
