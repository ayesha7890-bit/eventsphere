import { useEffect, useState } from 'react';
import api from '../api/api';
import SupportThread from '../components/SupportThread';
import './support.css';

const REFRESH_MS = 10000; // chat har 10 second baad khud update hoti hai

export default function Support() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ subject: '', message: '' });
  const [replyText, setReplyText] = useState({});
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  async function load() {
    try {
      const res = await api.get('/support/my');
      setTickets(res.data);
    } catch {
      /* poll fail ho to chup raho, purana data dikhta rahe */
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => clearInterval(timer);
  }, []);

  async function createTicket(e) {
    e.preventDefault();
    setError('');
    setSending(true);
    try {
      await api.post('/support', form);
      setForm({ subject: '', message: '' });
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not send your request');
    } finally {
      setSending(false);
    }
  }

  async function sendReply(id) {
    const text = (replyText[id] || '').trim();
    if (!text) return;
    setError('');
    try {
      await api.post('/support/' + id + '/reply', { text });
      setReplyText((prev) => ({ ...prev, [id]: '' }));
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not send reply');
    }
  }

  return (
    <div className="dir-page">
      <div className="dir-hero">
        <h1 className="dir-title">Contact Organizers</h1>
        <p className="dir-subtitle">
          Need help with your booth, application or schedule? Send a request to the expo team.
        </p>
      </div>

      <form className="sup-card" onSubmit={createTicket}>
        <h3>New request</h3>
        <input
          type="text"
          placeholder="Subject (e.g. Need a bigger booth)"
          value={form.subject}
          maxLength={120}
          onChange={(e) => setForm({ ...form, subject: e.target.value })}
          required
        />
        <textarea
          placeholder="Describe what you need..."
          value={form.message}
          maxLength={2000}
          onChange={(e) => setForm({ ...form, message: e.target.value })}
          required
        />
        {error && <p className="error">{error}</p>}
        <button type="submit" className="btn btn-red" disabled={sending}>
          {sending ? 'Sending...' : 'Send request'}
        </button>
      </form>

      <h3 className="sup-list-title">My requests</h3>
      {loading ? (
        <div className="dir-empty">Loading...</div>
      ) : tickets.length === 0 ? (
        <div className="dir-empty">You have not contacted the organizers yet.</div>
      ) : (
        tickets.map((t) => (
          <SupportThread
            key={t._id}
            ticket={t}
            userLabel="You"
            meta={'Opened ' + new Date(t.createdAt).toLocaleDateString('en-GB')}
            canReply={t.status === 'open'}
            value={replyText[t._id] || ''}
            onChange={(v) => setReplyText((prev) => ({ ...prev, [t._id]: v }))}
            onSend={() => sendReply(t._id)}
          />
        ))
      )}
    </div>
  );
}