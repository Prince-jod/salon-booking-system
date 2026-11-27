import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import SuccessMessage from '../components/SuccessMessage';
import Stars from '../components/Stars';
import { formatDate, getErrorMessage } from '../utils/format';

function Reviews() {
  const { user, isLoggedIn } = useAuth();
  const [searchParams] = useSearchParams();

  const [reviews, setReviews] = useState([]);
  const [averageRating, setAverageRating] = useState(0);
  const [toReview, setToReview] = useState([]); // completed appointments without a review

  const [appointmentId, setAppointmentId] = useState(searchParams.get('appointmentId') || '');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const isCustomer = isLoggedIn && user.role === 'customer';

  async function loadData() {
    try {
      const reviewResponse = await api.get('/reviews');
      setReviews(reviewResponse.data.reviews);
      setAverageRating(reviewResponse.data.averageRating);

      if (isCustomer) {
        const appointmentResponse = await api.get('/appointments/my', { params: { status: 'completed' } });
        const myReviewResponse = await api.get('/reviews/my');

        const reviewedIds = myReviewResponse.data.reviews.map((review) => review.appointmentId);
        const notReviewed = appointmentResponse.data.appointments.filter(
          (appointment) => !reviewedIds.includes(appointment.id)
        );

        setToReview(notReviewed);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setMessage('');

    if (!appointmentId) {
      setError('Please choose an appointment to review.');
      return;
    }

    setSaving(true);

    try {
      await api.post('/reviews', {
        appointmentId: Number(appointmentId),
        rating: rating,
        comment: comment,
      });

      setMessage('Thank you! Your review has been added.');
      setAppointmentId('');
      setComment('');
      setRating(5);
      loadData();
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
    <div className="container narrow-wide section">
      <h1 className="page-title">Customer Reviews</h1>
      <ErrorMessage message={error} />
      <SuccessMessage message={message} />

      {isCustomer && toReview.length > 0 && (
        <form className="card" onSubmit={handleSubmit}>
          <h3>Write a review</h3>

          <label htmlFor="which-appointment">Which appointment?</label>
          <select id="which-appointment" value={appointmentId} onChange={(e) => setAppointmentId(e.target.value)}>
            <option value="">Select a completed appointment</option>
            {toReview.map((appointment) => (
              <option key={appointment.id} value={appointment.id}>
                {appointment.service.name} with {appointment.staff.User.name} - {formatDate(appointment.appointmentDate)}
              </option>
            ))}
          </select>

          <p className="field-label">Rating</p>
          <div className="star-input">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                type="button"
                key={star}
                className={star <= rating ? 'star-button on' : 'star-button'}
                onClick={() => setRating(star)}
              >
                ★
              </button>
            ))}
          </div>

          <label htmlFor="comment">Comment</label>
          <textarea id="comment" rows="3" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="How was your visit?"></textarea>

          <button className="btn" type="submit" disabled={saving}>
            {saving ? 'Saving...' : 'Submit review'}
          </button>
        </form>
      )}

      {isCustomer && toReview.length === 0 && (
        <p className="muted">After an appointment is completed, you can review it here.</p>
      )}

      {!isLoggedIn && (
        <p className="muted"><Link to="/login">Login</Link> to review your completed appointments.</p>
      )}

      <h2 className="section-title left">
        What customers say {reviews.length > 0 && <span className="muted">({averageRating} ★ from {reviews.length})</span>}
      </h2>

      {reviews.length === 0 && <p className="muted">No reviews yet.</p>}

      {reviews.map((review) => (
        <div className="card review-card" key={review.id}>
          <Stars rating={review.rating} /> <strong>{review.customer.name}</strong>
          <p className="small muted">
            {review.service.name} with {review.staff.User.name}
          </p>
          {review.comment && <p>{review.comment}</p>}
          {review.reply && <p className="reply">Salon reply: {review.reply}</p>}
        </div>
      ))}
    </div>
  );
}

export default Reviews;
