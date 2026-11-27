import { useEffect, useState } from 'react';
import api from '../../api/axios';
import Loader from '../../components/Loader';
import ErrorMessage from '../../components/ErrorMessage';
import SuccessMessage from '../../components/SuccessMessage';
import Stars from '../../components/Stars';
import { formatDate, getErrorMessage } from '../../utils/format';

function AdminReviews() {
  const [reviews, setReviews] = useState([]);
  const [replyingId, setReplyingId] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function loadReviews() {
    try {
      const response = await api.get('/reviews');
      setReviews(response.data.reviews);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadReviews();
  }, []);

  function openReply(review) {
    setReplyingId(review.id);
    setReplyText(review.reply || '');
  }

  async function handleReply(event) {
    event.preventDefault();
    setError('');
    setMessage('');

    try {
      await api.put('/reviews/' + replyingId + '/reply', { reply: replyText });
      setMessage('Reply saved.');
      setReplyingId(null);
      setReplyText('');
      loadReviews();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  if (loading) {
    return <Loader />;
  }

  return (
    <div>
      <h1 className="page-title left">Reviews</h1>
      <ErrorMessage message={error} />
      <SuccessMessage message={message} />

      {reviews.length === 0 && <p className="muted">No reviews yet.</p>}

      {reviews.map((review) => (
        <div className="card review-card" key={review.id}>
          <Stars rating={review.rating} /> <strong>{review.customer.name}</strong>
          <p className="small muted">
            {review.service.name} with {review.staff.User.name} · {formatDate(String(review.createdAt).substring(0, 10))}
          </p>
          {review.comment && <p>{review.comment}</p>}

          {review.reply && replyingId !== review.id && <p className="reply">Reply: {review.reply}</p>}

          {replyingId === review.id ? (
            <form onSubmit={handleReply}>
              <textarea rows="2" value={replyText} onChange={(e) => setReplyText(e.target.value)} required></textarea>
              <div className="button-row">
                <button className="btn btn-small" type="submit">Save reply</button>
                <button className="btn btn-small btn-outline" type="button" onClick={() => setReplyingId(null)}>Cancel</button>
              </div>
            </form>
          ) : (
            <button className="btn btn-small btn-outline" onClick={() => openReply(review)}>
              {review.reply ? 'Edit reply' : 'Reply'}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

export default AdminReviews;
