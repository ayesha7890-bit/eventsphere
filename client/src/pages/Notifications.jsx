import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/api';

const LABELS = {
  application: 'Application',
  booth: 'Booth',
  schedule: 'Schedule',
  reminder: 'Reminder',
  system: 'Notice'
};

function when(n) {
  const d = new Date(n.type === 'reminder' && n.at ? n.at : n.createdAt);
  return d.toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export default function Notifications() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;

    async function load() {
      try {
        const res = await api.get('/notifications');
        if (!alive) return;
        setItems(res.data.items);
        setError('');
        // Page khulte hi sab read mark ho jati hain. Is baar ki "new" nishani abhi dikhti rahegi.
        if (res.data.items.some((n) => n.type !== 'reminder' && !n.read)) {
          await api.patch('/notifications/read-all');
          window.dispatchEvent(new Event('notifications-updated'));
        }
      } catch (err) {
        if (alive) setError(err.response?.data?.message || 'Notifications load nahi hui');
      } finally {
        if (alive) setLoading(false);
      }
    }

    load();
    const timer = setInterval(load, 30000);
    window.addEventListener('live-notification', load);
    return () => {
      alive = false;
      clearInterval(timer);
      window.removeEventListener('live-notification', load);
    };
  }, []);

  return (
    <div className="wrap" style={{ padding: '2.5rem 20px', maxWidth: 820 }}>
      <h2 style={{ fontSize: '2rem' }}>Notifications</h2>
      <p style={{ color: 'var(--muted)', marginTop: 0 }}>
        Application updates, booth changes, schedule changes and reminders for sessions you bookmarked.
      </p>

      {loading && <p style={{ color: 'var(--muted)' }}>Loading...</p>}
      {error && <p className="error">{error}</p>}
      {!loading && !error && items.length === 0 && (
        <div className="card" style={{ color: 'var(--muted)' }}>You are all caught up. Nothing new right now.</div>
      )}

      <div className="notif-list">
        {items.map((n) => (
          <div key={n._id} className={'notif' + (!n.read ? ' unread' : '')}>
            <div className="notif-top">
              <span className={'notif-tag notif-' + n.type}>{LABELS[n.type] || 'Notice'}</span>
              <span className="notif-time">{when(n)}</span>
            </div>
            <h4>{n.title}</h4>
            {n.body && <p>{n.body}</p>}
            {n.link && <Link to={n.link}>Open</Link>}
          </div>
        ))}
      </div>
    </div>
  );
}
