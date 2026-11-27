import { useEffect, useState } from 'react';
import api from '../../api/axios';
import Loader from '../../components/Loader';
import ErrorMessage from '../../components/ErrorMessage';
import { formatPrice, getErrorMessage } from '../../utils/format';

function AdminRevenue() {
  const [revenue, setRevenue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadRevenue() {
      try {
        const response = await api.get('/admin/revenue');
        setRevenue(response.data.revenue);
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    }

    loadRevenue();
  }, []);

  if (loading) {
    return <Loader />;
  }

  if (!revenue) {
    return <ErrorMessage message={error || 'Could not load revenue'} />;
  }

  // The tallest month is 100% wide, the others are shown relative to it
  let highest = 0;
  for (let i = 0; i < revenue.monthlyRevenue.length; i++) {
    if (revenue.monthlyRevenue[i].revenue > highest) {
      highest = revenue.monthlyRevenue[i].revenue;
    }
  }

  return (
    <div>
      <h1 className="page-title left">Revenue</h1>
      <p className="muted">Counts appointments that are paid and not cancelled.</p>

      <div className="grid grid-3">
        <div className="stat-card success"><p>Total revenue</p><h2>{formatPrice(revenue.totalRevenue)}</h2></div>
        <div className="stat-card info"><p>This month</p><h2>{formatPrice(revenue.thisMonthRevenue)}</h2></div>
        <div className="stat-card"><p>Paid appointments</p><h2>{revenue.paidAppointments}</h2></div>
      </div>

      <h2 className="section-title left">Last 6 months</h2>
      <div className="card">
        {revenue.monthlyRevenue.map((item) => {
          let width = 0;
          if (highest > 0) {
            width = (item.revenue / highest) * 100;
          }

          return (
            <div className="bar-row" key={item.month}>
              <span className="bar-label">{item.month}</span>
              <div className="bar-track">
                <div className="bar-fill" style={{ width: width + '%' }}></div>
              </div>
              <span className="bar-value">{formatPrice(item.revenue)}</span>
            </div>
          );
        })}
      </div>

      <h2 className="section-title left">Revenue by service</h2>
      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Service</th>
              <th>Appointments</th>
              <th>Revenue</th>
            </tr>
          </thead>
          <tbody>
            {revenue.revenueByService.length === 0 && (
              <tr><td colSpan="3" className="muted">No paid appointments yet.</td></tr>
            )}
            {revenue.revenueByService.map((item) => (
              <tr key={item.serviceName}>
                <td>{item.serviceName}</td>
                <td>{item.appointments}</td>
                <td>{formatPrice(item.revenue)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default AdminRevenue;
