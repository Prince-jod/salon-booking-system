import { Link } from 'react-router-dom';

function NotFound() {
  return (
    <div className="container narrow section center">
      <h1>404</h1>
      <p className="muted">This page does not exist.</p>
      <Link to="/" className="btn">Go home</Link>
    </div>
  );
}

export default NotFound;
