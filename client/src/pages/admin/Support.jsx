import { useEffect, useState } from 'react';
import api from '../../api/api';
import SupportThread from '../../components/SupportThread';
import '../support.css';

const REFRESH_MS = 10000;

export default function AdminSupport() {
  const [tickets, setTickets] = useState([]);
  const [status, setStatus] = useState('');
  const [replyText, setReplyText] = useState({});
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    async function load() {
      if (document.hidden) return;
      try {
        const res = await api.get('/support' + (status ? '?status=' + status : ''));
        if (alive) setTickets(res.data);
      } catch (err) {
        if (alive) setError(err.response?.data?.message || 'Requests load nahi hue');
      }
    }
    load();
    const timer = setInterval(load, REFRESH_MS);
    document.addEventListener('visibilitychange', load);
    return () => {
      alive = false;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', load);
    };
  }, [status]);

  async function reload() {
    const res = await api.get('/support' + (status ? '?status=' + status : ''));
    setTickets(res.data);
  }

  async function sendReply(id) {
    const text = (replyText[id] || '').trim();
    if (!text) return;
    setError('');
    try {
      await api.post('/support/' + id + '/reply', { text });
      setReplyText((prev) => ({ ...prev, [id]: '' }));
      await reload();
    } catch (err) {
      setError(err.response?.data?.message || 'Reply nahi gaya');
    }
  }

  async function toggleStatus(t) {
    setError('');
    try {
      await api.patch('/support/' + t._id + '/status', {
        status: t.status === 'open' ? 'closed' : 'open'
      });
      await reload();
    } catch (err) {
      setError(err.response?.data?.message || 'Update nahi hua');
    }
  }

  // Wo open tickets jin ka aakhri message exhibitor ka hai (admin ka jawab baaki)
  const waiting = tickets.filter(
    (t) => t.status === 'open' && t.messages[t.messages.length - 1]?.from === 'user'
  ).length;

  return (
    <>
      <h2>Support</h2>
      <p style={{ color: 'var(--muted)', marginTop: 0 }}>
        Requests from exhibitors.{' '}
        {waiting > 0 && <b style={{ color: 'var(--warn)' }}>{waiting} waiting for your reply</b>}
      </p>

      <div className="toolbar">
        <div>
          <label style={{ marginTop: 0 }}>Status</label>
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All</option>
            <option value="open">Open</option>
            <option value="closed">Closed</option>
          </select>
        </div>
      </div>

      {error && <p className="error">{error}</p>}

      <div style={{ marginTop: 20 }}>
        {tickets.length === 0 && <p style={{ color: 'var(--muted)' }}>No requests found</p>}
        {tickets.map((t) => {
          const needsReply = t.status === 'open' && t.messages[t.messages.length - 1]?.from === 'user';
          return (
            <SupportThread
              key={t._id}
              ticket={t}
              userLabel={t.user?.name || 'Exhibitor'}
              meta={
                <>
                  {t.user?.name} · {t.user?.email}
                  {needsReply && <span className="sup-wait">Awaiting reply</span>}
                </>
              }
              actions={
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => toggleStatus(t)}>
                  {t.status === 'open' ? 'Close' : 'Reopen'}
                </button>
              }
              canReply
              value={replyText[t._id] || ''}
              onChange={(v) => setReplyText((prev) => ({ ...prev, [t._id]: v }))}
              onSend={() => sendReply(t._id)}
            />
          );
        })}
      </div>
    </>
  );
}