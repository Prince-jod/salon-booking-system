import { Link } from 'react-router-dom';
import { SALON_NAME } from '../config';

function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <p className="footer-brand">{SALON_NAME}</p>
            <p>Hair, skin and beauty care by a team you can trust. Book online in a few clicks.</p>
          </div>

          <div>
            <h4>Explore</h4>
            <Link to="/services">Services</Link>
            <Link to="/staff">Our Team</Link>
            <Link to="/reviews">Reviews</Link>
          </div>

          <div>
            <h4>Your account</h4>
            <Link to="/book">Book an appointment</Link>
            <Link to="/my-appointments">My Appointments</Link>
            <Link to="/profile">Profile</Link>
          </div>
        </div>

        <p className="footer-copy">© {new Date().getFullYear()} {SALON_NAME}. All rights reserved.</p>
      </div>
    </footer>
  );
}

export default Footer;
