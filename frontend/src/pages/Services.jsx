import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import { formatPrice, getErrorMessage } from '../utils/format';

function Services() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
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

    loadServices();
  }, []);

  if (loading) {
    return <Loader />;
  }

  return (
    <div className="container section">
      <h1 className="page-title">Our Services</h1>
      <ErrorMessage message={error} />

      {services.length === 0 && !error && <p className="muted">No services available yet.</p>}

      <div className="grid grid-3">
        {services.map((service) => (
          <div className="card service-card" key={service.id}>
            <div className="service-icon">✦</div>
            <h3>{service.name}</h3>
            <p className="muted">{service.description}</p>
            <p className="price">
              {formatPrice(service.price)} <span className="muted">· {service.duration} min</span>
            </p>
            <div className="button-row">
              <Link to={'/services/' + service.id} className="btn btn-small btn-outline">Details</Link>
              <Link to={'/book?serviceId=' + service.id} className="btn btn-small">Book now</Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default Services;
