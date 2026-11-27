import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { SALON_NAME } from '../config';

// Sidebar + current admin page
function AdminLayout() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <Link to="/admin" className="brand"><span className="brand-mark">✂</span> {SALON_NAME}</Link>
        <p className="sidebar-label">Admin Panel</p>

        <nav className="admin-nav">
          <NavLink to="/admin" end>Dashboard</NavLink>
          <NavLink to="/admin/appointments">Appointments</NavLink>
          <NavLink to="/admin/customers">Customers</NavLink>
          <NavLink to="/admin/staff">Staff</NavLink>
          <NavLink to="/admin/services">Services</NavLink>
          <NavLink to="/admin/assign-services">Assign Services</NavLink>
          <NavLink to="/admin/availability">Availability</NavLink>
          <NavLink to="/admin/reviews">Reviews</NavLink>
          <NavLink to="/admin/revenue">Revenue</NavLink>
        </nav>

        <div className="sidebar-bottom">
          <Link to="/">← View website</Link>
          <button className="btn btn-small btn-outline-light" onClick={handleLogout}>Logout</button>
        </div>
      </aside>

      <section className="admin-content">
        <Outlet />
      </section>
    </div>
  );
}

export default AdminLayout;
