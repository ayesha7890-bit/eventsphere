import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import api from '../api/api';
import Avatar from './Avatar';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { connectLive } from '../utils/live';
import './navbar.css';

// Har role ke liye: main = upar bar mein, tools = user menu mein (mobile par drawer mein)
function getMenu(user) {
  const base = [
    { to: '/expos', label: 'Expos' },
    { to: '/exhibitors', label: 'Exhibitors' }
  ];
  if (!user) return { main: base, toolsTitle: '', tools: [] };

  if (user.role === 'admin') {
    return {
      main: [{ to: '/expos', label: 'Expos' }, { to: '/admin', label: 'Admin Panel' }],
      toolsTitle: '',
      tools: []
    };
  }
  if (user.role === 'exhibitor') {
    return {
      main: [
        ...base,
        { to: '/my-applications', label: 'My Applications' },
        { to: '/messages', label: 'Inquiries' }
      ],
      toolsTitle: 'Exhibitor tools',
      tools: [
        { to: '/neighbours', label: 'Neighbours' },
        { to: '/support', label: 'Contact organizers' },
        { to: '/profile', label: 'Company profile' }
      ]
    };
  }
  // attendee
  return {
    main: [
      ...base,
      { to: '/my-schedule', label: 'My Schedule' },
      { to: '/messages', label: 'Messages' }
    ],
    toolsTitle: '',
    tools: []
  };
}

function Icon({ children }) {
  return (
    <svg
      width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export default function Navbar() {
  const { user, logout } = useAuth();
  const { theme, toggle: toggleTheme } = useTheme();
  const navigate = useNavigate();
  const { main, toolsTitle, tools } = getMenu(user);
  const [unread, setUnread] = useState(0);
  const [panel, setPanel] = useState(null); // null | 'user' | 'mobile'
  const boxRef = useRef(null);

  // Naye notifications ka count har 30 second baad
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

  // Live updates: server push se notification foran aati hai (polling backup ke taur par chalti rehti hai)
  useEffect(() => {
    if (!user) return undefined;
    return connectLive((name) => {
      if (name === 'notification') {
        window.dispatchEvent(new Event('live-notification'));
        window.dispatchEvent(new Event('notifications-updated'));
      }
    });
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Bahar click ya Escape dabane par menu band
  useEffect(() => {
    function onClick(e) {
      if (boxRef.current && !boxRef.current.contains(e.target)) setPanel(null);
    }
    function onKey(e) {
      if (e.key === 'Escape') setPanel(null);
    }
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const close = () => setPanel(null);
  const toggle = (name) => setPanel((p) => (p === name ? null : name));

  function handleLogout() {
    close();
    logout();
    navigate('/login');
  }

  const linkClass = ({ isActive }) => 'tn-link' + (isActive ? ' active' : '');
  const itemClass = ({ isActive }) => 'tn-item' + (isActive ? ' active' : '');

  return (
    <nav className="tn" aria-label="Main navigation" ref={boxRef}>
      <div className="wrap tn-inner">
        <Link to="/" className="tn-brand" onClick={close}>
          <img className="tn-logo" src="/logo-mark.png" alt="" width="32" height="29" />
          Event<b>Sphere</b>
        </Link>

        {/* Desktop: sirf zaroori links */}
        <div className="tn-links">
          {main.map((l) => (
            <NavLink key={l.to} to={l.to} className={linkClass} onClick={close}>
              {l.label}
            </NavLink>
          ))}
        </div>

        <div className="tn-right">
          <button
            type="button"
            className="tn-icon"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to the light theme' : 'Switch to the dark theme'}
            title={theme === 'dark' ? 'Light theme' : 'Dark theme'}
          >
            {theme === 'dark' ? (
              <Icon>
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
              </Icon>
            ) : (
              <Icon>
                <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
              </Icon>
            )}
          </button>
          {user && user.role !== 'admin' && (
            <Link
              to="/notifications"
              className="tn-icon"
              onClick={close}
              aria-label={unread > 0 ? 'Notifications, ' + unread + ' unread' : 'Notifications'}
              title="Notifications"
            >
              <Icon>
                <path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8" />
                <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
              </Icon>
              {unread > 0 && <span className="tn-badge">{unread > 9 ? '9+' : unread}</span>}
            </Link>
          )}

          {user ? (
            <div className="tn-user-wrap">
              <button
                type="button"
                className="tn-user"
                aria-haspopup="true"
                aria-expanded={panel === 'user'}
                onClick={() => toggle('user')}
              >
                <Avatar src={user.avatar} name={user.name} size={30} />
                <span className="tn-user-name">{user.name}</span>
                <svg className="tn-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </button>

              {panel === 'user' && (
                <div className="tn-menu">
                  <div className="tn-menu-head">
                    <strong>{user.name}</strong>
                    <span className="tn-role">{user.role}</span>
                  </div>
                  <NavLink to="/account" className={itemClass} onClick={close}>My account</NavLink>
                  {tools.length > 0 && (
                    <>
                      <div className="tn-label">{toolsTitle}</div>
                      {tools.map((l) => (
                        <NavLink key={l.to} to={l.to} className={itemClass} onClick={close}>
                          {l.label}
                        </NavLink>
                      ))}
                    </>
                  )}
                  <div className="tn-sep" />
                  <button type="button" className="tn-item tn-logout" onClick={handleLogout}>
                    Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="tn-guest">
              <Link to="/login" className="tn-login">Login</Link>
              <Link to="/register" className="btn tn-cta">Register</Link>
            </div>
          )}

          {/* Mobile: hamburger */}
          <button
            type="button"
            className="tn-burger"
            aria-label={panel === 'mobile' ? 'Close menu' : 'Open menu'}
            aria-expanded={panel === 'mobile'}
            onClick={() => toggle('mobile')}
          >
            {panel === 'mobile' ? (
              <Icon><path d="M6 6l12 12M18 6 6 18" /></Icon>
            ) : (
              <Icon><path d="M4 7h16M4 12h16M4 17h16" /></Icon>
            )}
          </button>
        </div>
      </div>

      {/* Mobile drawer: saare links ek saaf list mein */}
      {panel === 'mobile' && (
        <div className="tn-drawer">
          <div className="wrap">
            {user && (
              <div className="tn-drawer-user">
                <Avatar src={user.avatar} name={user.name} size={38} />
                <div>
                  <strong>{user.name}</strong>
                  <span className="tn-role">{user.role}</span>
                </div>
              </div>
            )}

            {main.map((l) => (
              <NavLink key={l.to} to={l.to} className={itemClass} onClick={close}>{l.label}</NavLink>
            ))}

            {tools.length > 0 && (
              <>
                <div className="tn-label">{toolsTitle}</div>
                {tools.map((l) => (
                  <NavLink key={l.to} to={l.to} className={itemClass} onClick={close}>{l.label}</NavLink>
                ))}
              </>
            )}

            <div className="tn-sep" />
            {user ? (
              <>
                {user.role !== 'admin' && (
                  <NavLink to="/notifications" className={itemClass} onClick={close}>
                    Notifications{unread > 0 && <span className="tn-badge inline">{unread}</span>}
                  </NavLink>
                )}
                <NavLink to="/account" className={itemClass} onClick={close}>My account</NavLink>
                <button type="button" className="tn-item tn-logout" onClick={handleLogout}>Logout</button>
              </>
            ) : (
              <div className="tn-drawer-guest">
                <Link to="/login" className="btn btn-ghost" onClick={close}>Login</Link>
                <Link to="/register" className="btn" onClick={close}>Register</Link>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
