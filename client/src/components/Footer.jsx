import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './footer.css';


export default function Footer() {
  const { user } = useAuth();

  return (
    <footer className="site-footer">
      <div className="wrap site-footer-inner">
        <div className="site-footer-brand">
          <strong>
            <img src="/logo-mark.png" alt="" width="28" height="25" />
            Event<b>Sphere</b>
          </strong>
          <p>© {new Date().getFullYear()} EventSphere Management. All rights reserved.</p>
        </div>

        <nav className="site-footer-links" aria-label="Footer navigation">
          <Link to="/expos">Expos</Link>
          <Link to="/exhibitors">Exhibitors</Link>
          <Link to="/privacy">Privacy</Link>
          <Link to="/terms">Terms</Link>
          {user ? (
            <Link to="/account">My account</Link>
          ) : (
            <>
              <Link to="/login">Login</Link>
              <Link to="/register">Register</Link>
            </>
          )}
        </nav>
      </div>
    </footer>
  );
}
