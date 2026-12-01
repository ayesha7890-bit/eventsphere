import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import api from '../api/api';
import Avatar from './Avatar';
import { useAuth } from '../context/AuthContext';

// Har role ko kaun se links nazar aayenge (doc ke hisaab se)
function getLinks(user) {
  const common = [
    { to: '/expos', label: 'Expos' },
    { to: '/exhibitors', label: 'Exhibitors' }
  ];

  if (!user) return common;

  if (user.role === 'admin') {
    return [{ to: '/expos', label: 'Expos' }, { to: '/admin', label: 'Admin Panel' }];
  }
  if (user.role === 'exhibitor') {
    return [
      ...common,
      { to: '/my-applications', label: 'My Applications' },
      { to: '/messages', label: 'Inquiries' },
      { to: '/profile', label: 'Profile' },
      { to: '/neighbours', label: 'Neighbours' },
      { to: '/support', label: 'Support' },
      { to: '/notifications', label: 'Notifications' }
    ];
  }
  // attendee
  return [
    ...common,
    { to: '/my-schedule', label: 'My Schedule' },
    { to: '/messages', label: 'Messages' },
    { to: '/notifications', label: 'Notifications' }
  ];
}

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const links = getLinks(user);
  const [unread, setUnread] = useState(0);

  // Naye notifications ka count har 30 second baad aur jab page unhe read kare
  useEffect(() => {
    if (!user || user.role === 'admin') return undefined;
    let alive = true;
    function load() {
      api.get('/notifications/unread-count')
        .then((res) => alive && setUnread(res.data.unread))
        .catch(() => {});
    }
    load();
    const timer = setInterval(load, 30000);
    window.addEventListener('notifications-updated', load);
    return () => {
      alive = false;
      clearInterval(timer);
      window.removeEventListener('notifications-updated', load);
    };
  }, [user]);

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <nav className="nav">
      <div className="wrap nav-inner">
        {/* Brand */}
        <Link to="/" className="nav-brand">
          <span className="nav-dot" />
          Event<b>Sphere</b>
        </Link>

        {/* Saare links ek hi jagah, logo ke saath */}
        <div className="nav-links">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.to === '/'}
              className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}
            >
              {l.label}
              {l.to === '/notifications' && unread > 0 && <span className="nav-badge">{unread}</span>}
            </NavLink>
          ))}
        </div>

        {/* Right side: login ya user ki maloomat */}
        <div className="nav-right">
          {user ? (
            <>
              <Link to="/account" className="nav-user" title="My account">
                <Avatar src={user.avatar} name={user.name} size={28} />
                <span className="nav-name">{user.name}</span>
                <span className="nav-role">{user.role}</span>
              </Link>
              <button className="btn nav-btn" onClick={handleLogout}>Logout</button>
            </>
          ) : (
            <>
              <Link to="/login" className="nav-login">Login</Link>
              <Link to="/register" className="btn nav-btn">Register</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}