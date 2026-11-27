import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../api/axios';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import Stars from '../components/Stars';
import { formatPrice, getErrorMessage } from '../utils/format';

function ServiceDetails() {
  const { id } = useParams();

  const [service, setService] = useState(null);
  const [staff, setStaff] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [averageRating, setAverageRating] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      setError('');

      try {
        const serviceResponse = await api.get('/services/' + id);
        setService(serviceResponse.data.service);

        const staffResponse = await api.get('/services/' + id + '/staff');
        setStaff(staffResponse.data.staff);

        const reviewResponse = await api.get('/reviews', { params: { serviceId: id } });
        setReviews(reviewResponse.data.reviews);
        setAverageRating(reviewResponse.data.averageRating);
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [id]);

  if (loading) {
    return <Loader />;
  }

  if (error || !service) {
    return (
      <div className="container section">
        <ErrorMessage message={error || 'Service not found'} />
        <Link to="/services">← Back to services</Link>
      </div>
    );
  }

  return (
    <div className="container section">
      <Link to="/services">← Back to services</Link>

      <div className="card top-space">
        <h1>{service.name}</h1>
        <p>{service.description}</p>
        <p className="price">
          {formatPrice(service.price)} <span className="muted">· {service.duration} minutes</span>
        </p>
        <Link to={'/book?serviceId=' + service.id} className="btn">Book this service</Link>
      </div>

      <h2 className="section-title left">Who can do this service</h2>
      {staff.length === 0 ? (
        <p className="muted">No stylist is available for this service right now.</p>
      ) : (
        <div className="grid grid-3">
          {staff.map((member) => (
            <div className="card" key={member.id}>
              <h3>{member.User.name}</h3>
              <p className="muted">{member.specialization}</p>
              <Link
                to={'/book?serviceId=' + service.id + '&staffId=' + member.id}
                className="btn btn-small"
              >
                Book with {member.User.name.split(' ')[0]}
              </Link>
            </div>
          ))}
        </div>
      )}

      <h2 className="section-title left">
        Reviews {reviews.length > 0 && <span className="muted">({averageRating} ★ from {reviews.length})</span>}
      </h2>
      {reviews.length === 0 ? (
        <p className="muted">No reviews yet for this service.</p>
      ) : (
        reviews.map((review) => (
          <div className="card review-card" key={review.id}>
            <Stars rating={review.rating} /> <strong>{review.customer.name}</strong>
            <p>{review.comment}</p>
            {review.reply && <p className="reply">Salon reply: {review.reply}</p>}
          </div>
        ))
      )}
    </div>
  );
}

export default ServiceDetails;
