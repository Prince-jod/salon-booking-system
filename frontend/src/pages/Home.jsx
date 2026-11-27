import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import Loader from '../components/Loader';
import { formatPrice } from '../utils/format';
import { SALON_NAME } from '../config';

function Home() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadServices() {
      try {
        const response = await api.get('/services');
        setServices(response.data.services.slice(0, 3));
      } catch (error) {
        setServices([]);
      } finally {
        setLoading(false);
      }
    }

    loadServices();
  }, []);

  return (
    <div>
      <section className="hero">
        <div className="container hero-inner">
          <div>
            <span className="hero-tag">Book online in under a minute</span>
            <h1>Look good. Feel amazing.</h1>
            <p>
              Book your hair, skin and beauty appointments at {SALON_NAME} in a few
              clicks. Pick your stylist, choose a time and pay online.
            </p>
            <div className="hero-actions">
              <Link to="/services" className="btn btn-large">Book an appointment</Link>
              <Link to="/staff" className="btn btn-large btn-outline-light">Meet the team</Link>
            </div>
          </div>

          <div className="hero-art">
            <div className="hero-arch">💇‍♀️</div>
            <div className="hero-float">
              <div className="dot">✓</div>
              <div>
                <strong>Booking confirmed</strong>
                <span>Reminder sent to your email</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="trust-strip">
        <div className="container trust-inner">
          <span>✦ Expert stylists</span>
          <span>✦ Secure online payment</span>
          <span>✦ Email reminders</span>
          <span>✦ Easy rescheduling</span>
        </div>
      </div>

      <section className="container section">
        <h2 className="section-title">How it works</h2>
        <div className="grid grid-4">
          <div className="card step-card">
            <div className="step-number">1</div>
            <h3>Choose a service</h3>
            <p className="muted">Browse our services and prices.</p>
          </div>
          <div className="card step-card">
            <div className="step-number">2</div>
            <h3>Pick your stylist</h3>
            <p className="muted">Select a team member you like.</p>
          </div>
          <div className="card step-card">
            <div className="step-number">3</div>
            <h3>Select a time</h3>
            <p className="muted">See free slots for your date.</p>
          </div>
          <div className="card step-card">
            <div className="step-number">4</div>
            <h3>Pay online</h3>
            <p className="muted">Secure payment confirms your booking.</p>
          </div>
        </div>
      </section>

      <section className="container section">
        <h2 className="section-title">Popular services</h2>

        {loading ? (
          <Loader />
        ) : services.length === 0 ? (
          <p className="muted center">Services will appear here soon.</p>
        ) : (
          <div className="grid grid-3">
            {services.map((service) => (
              <div className="card service-card" key={service.id}>
                <div className="service-icon">✦</div>
                <h3>{service.name}</h3>
                <p className="muted">{service.description}</p>
                <p className="price">{formatPrice(service.price)} <span className="muted">· {service.duration} min</span></p>
                <div className="button-row">
                  <Link to={'/services/' + service.id} className="btn btn-small btn-outline">View details</Link>
                  <Link to={'/book?serviceId=' + service.id} className="btn btn-small">Book now</Link>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="center top-space">
          <Link to="/services" className="btn btn-outline">See all services</Link>
        </div>

        <div className="cta-band">
          <h2>Ready for a fresh look?</h2>
          <p>Choose your service and pick a time that suits you.</p>
          <Link to="/services" className="btn btn-large">Book now</Link>
        </div>
      </section>
    </div>
  );
}

export default Home;
