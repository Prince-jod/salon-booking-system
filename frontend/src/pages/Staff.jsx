import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import { getErrorMessage } from '../utils/format';

function Staff() {
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadStaff() {
      try {
        const response = await api.get('/staff');
        setStaff(response.data.staff);
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    }

    loadStaff();
  }, []);

  if (loading) {
    return <Loader />;
  }

  return (
    <div className="container section">
      <h1 className="page-title">Meet Our Team</h1>
      <ErrorMessage message={error} />

      {staff.length === 0 && !error && <p className="muted">No team members yet.</p>}

      <div className="grid grid-3">
        {staff.map((member) => (
          <div className="card staff-card" key={member.id}>
            <div className="avatar">{member.User.name.charAt(0)}</div>
            <h3>{member.User.name}</h3>
            <p className="muted">{member.specialization}</p>
            <p className="small">{member.experience} years experience</p>
            {member.bio && <p>{member.bio}</p>}

            <div className="chips">
              {member.services.map((service) => (
                <span className="chip" key={service.id}>{service.name}</span>
              ))}
            </div>

            <Link to={'/book?staffId=' + member.id} className="btn btn-small top-space">
              Book with {member.User.name.split(' ')[0]}
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}

export default Staff;
