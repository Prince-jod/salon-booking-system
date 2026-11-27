import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Wrap a page with this to make it available only to logged-in users.
// adminOnly = true means only admins can open it.
function ProtectedRoute({ children, adminOnly }) {
  const { isLoggedIn, isAdmin } = useAuth();
  const location = useLocation();

  if (!isLoggedIn) {
    // Remember where the user wanted to go, so we can send them back after login
    return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />;
  }

  if (adminOnly && !isAdmin) {
    return <Navigate to="/" replace />;
  }

  return children;
}

export default ProtectedRoute;
