import { Link, useNavigate } from 'react-router-dom';
import { CalendarIcon, PinIcon } from '../components/Icons';
import { goWithTransition } from '../utils/viewTransition';
import { useAuth } from '../context/AuthContext';
import { useEffect, useState } from 'react';
import api from '../api/api';

function formatDate(d) {
  return new Date(d).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
}

// Open an expo: the clicked card (and its title) grow into the detail banner.
function openExpo(ev, navigate, expo) {
  if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button > 0) return; // let the browser handle new tab clicks
  ev.preventDefault();
  const card = ev.currentTarget.closest('.expo-card');
  goWithTransition(navigate, '/expos/' + expo._id, { state: { expo } }, [
    [card, 'expo-hero'],
    [card && card.querySelector('.expo-card-title'), 'expo-title'],
  ]);
}

export default function Expos() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [expos, setExpos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/expos')
      .then((res) => setExpos(res.data))
      .catch(() => setError('Could not load expos. Is the server running?'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="wrap expos-page">
      <div className="expos-header">
        <h2>Upcoming Expos</h2>
        <p>Browse curated exhibitions, explore 3D floor plans, and book your spot.</p>
      </div>

      {loading && <p className="muted">Loading expos...</p>}
      {error && <p className="error">{error}</p>}
      {!loading && !error && expos.length === 0 && (
        <p className="muted">No expos yet. Please check back soon.</p>
      )}

      <div className="expo-grid">
        {expos.map((e) => (
          <article
            className="expo-card is-link"
            key={e._id}
            onClick={(ev) => {
              if (ev.target.closest('a,button')) return;
              openExpo(ev, navigate, e);
            }}
          >
            <div>
              <div className="expo-card-top">
                <span className="expo-card-theme">{e.theme || 'General'}</span>
                <span className={'badge badge-' + e.status}>{e.status}</span>
              </div>

              <h3 className="expo-card-title">
                <Link to={'/expos/' + e._id} onClick={(ev) => openExpo(ev, navigate, e)} className="expo-card-link">
                  {e.title}
                </Link>
              </h3>

              <div className="expo-card-info">
                <span><CalendarIcon />{formatDate(e.startDate)} to {formatDate(e.endDate)}</span>
                <span><PinIcon />{e.location}</span>
              </div>

              <p className="expo-card-desc">{e.description}</p>
            </div>

            <div className="expo-card-actions">
              <Link to={'/expos/' + e._id} onClick={(ev) => openExpo(ev, navigate, e)} className="btn">
                Explore & Schedule
              </Link>

              {user?.role === 'exhibitor' && e.status !== 'completed' && (
                <Link to={'/expos/' + e._id + '/apply'} className="btn btn-red">
                  Apply Now
                </Link>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}