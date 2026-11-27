import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { SALON_NAME } from '../config';

function Navbar() {
  const { user, isLoggedIn, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  function handleLogout() {
    logout();
    setMenuOpen(false);
    navigate('/');
  }

  function closeMenu() {
    setMenuOpen(false);
  }

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand" onClick={closeMenu}>
          <span className="brand-mark">✂</span> {SALON_NAME}
        </Link>

        <button className="menu-button" onClick={() => setMenuOpen(!menuOpen)}>
          ☰
        </button>

        <nav className={menuOpen ? 'nav-links open' : 'nav-links'}>
          <NavLink to="/" end onClick={closeMenu}>Home</NavLink>
          <NavLink to="/services" onClick={closeMenu}>Services</NavLink>
          <NavLink to="/staff" onClick={closeMenu}>Our Team</NavLink>
          <NavLink to="/reviews" onClick={closeMenu}>Reviews</NavLink>

          {isLoggedIn && !isAdmin && (
            <NavLink to="/my-appointments" onClick={closeMenu}>My Appointments</NavLink>
          )}

          {isAdmin && (
            <NavLink to="/admin" onClick={closeMenu}>Admin Panel</NavLink>
          )}

          {isLoggedIn ? (
            <>
              <NavLink to="/profile" onClick={closeMenu}>Hi, {user.name.split(' ')[0]}</NavLink>
              <button className="btn btn-small btn-outline" onClick={handleLogout}>Logout</button>
            </>
          ) : (
            <>
              <NavLink to="/login" onClick={closeMenu}>Login</NavLink>
              <Link to="/register" className="btn btn-small" onClick={closeMenu}>Sign up</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

export default Navbar;
