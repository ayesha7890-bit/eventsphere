import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/api';
import './neighbours.css';

const RELATION = { 'next-door': 'Next door', 'same-row': 'Same row', other: 'In this expo' };

function fixUrl(url) {
  return /^https?:\/\//i.test(url) ? url : 'https://' + url;
}

export default function Neighbours() {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [active, setActive] = useState(null); // jis neighbour ka message form khula hai
  const [form, setForm] = useState({ subject: '', message: '' });
  const [sending, setSending] = useState(false);

  useEffect(() => {
    api
      .get('/neighbours')
      .then((res) => setGroups(res.data))
      .catch((err) => setError(err.response?.data?.message || 'Neighbours load nahi hue'))
      .finally(() => setLoading(false));
  }, []);

  function openForm(id) {
    setActive(id);
    setForm({ subject: '', message: '' });
    setNotice('');
    setError('');
  }

  async function send(e) {
    e.preventDefault();
    setSending(true);
    setError('');
    try {
      await api.post('/messages', {
        exhibitorId: active,
        subject: form.subject,
        message: form.message
      });
      setActive(null);
      setNotice('Message sent! Replies will appear in your Inquiries page.');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not send message');
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="dir-page">
      <div className="dir-hero">
        <h1 className="dir-title">Neighbouring Exhibitors</h1>
        <p className="dir-subtitle">
          See who is around your booth, exchange contact details and start a conversation.
        </p>
      </div>

      {notice && <p className="success">{notice}</p>}
      {error && <p className="error">{error}</p>}

      {loading ? (
        <div className="dir-empty">Loading...</div>
      ) : groups.length === 0 ? (
        <div className="dir-empty">
          Neighbours appear once your application is approved and you have a booth.{' '}
          <Link to="/my-applications">Check my applications</Link>
        </div>
      ) : (
        groups.map((g) => (
          <section key={g.expo.id} className="nb-group">
            <div className="nb-group-head">
              <h3>{g.expo.title}</h3>
              <span className="nb-mybooth">Your booth: {g.myBooth}</span>
            </div>

            {g.neighbours.length === 0 ? (
              <p className="nb-empty">No other exhibitors have booths in this expo yet.</p>
            ) : (
              <div className="nb-grid">
                {g.neighbours.map((n) => (
                  <div className="nb-card" key={n.id}>
                    <div className="nb-card-top">
                      <div style={{ minWidth: 0 }}>
                        <h4>{n.companyName}</h4>
                        <span className="nb-cat">{n.category}</span>
                      </div>
                      <div className="nb-badges">
                        <span className="nb-booth">Booth {n.booth}</span>
                        <span className={'nb-rel ' + n.relation}>{RELATION[n.relation]}</span>
                      </div>
                    </div>

                    <ul className="nb-contact">
                      {n.contactPerson && <li><span>Contact</span>{n.contactPerson}</li>}
                      {n.contactEmail && (
                        <li><span>Email</span><a href={'mailto:' + n.contactEmail}>{n.contactEmail}</a></li>
                      )}
                      {n.contactPhone && (
                        <li><span>Phone</span><a href={'tel:' + n.contactPhone}>{n.contactPhone}</a></li>
                      )}
                      {n.website && (
                        <li>
                          <span>Website</span>
                          <a href={fixUrl(n.website)} target="_blank" rel="noopener noreferrer">{n.website}</a>
                        </li>
                      )}
                    </ul>

                    {active === n.id ? (
                      <form className="nb-form" onSubmit={send}>
                        <input
                          type="text"
                          placeholder="Subject (e.g. Joint promotion?)"
                          value={form.subject}
                          maxLength={120}
                          onChange={(e) => setForm({ ...form, subject: e.target.value })}
                          required
                        />
                        <textarea
                          placeholder="Write your message..."
                          value={form.message}
                          maxLength={2000}
                          onChange={(e) => setForm({ ...form, message: e.target.value })}
                          required
                        />
                        <div className="nb-form-actions">
                          <button type="submit" className="btn btn-red" disabled={sending}>
                            {sending ? 'Sending...' : 'Send'}
                          </button>
                          <button type="button" className="btn btn-ghost" onClick={() => setActive(null)}>
                            Cancel
                          </button>
                        </div>
                      </form>
                    ) : (
                      <button type="button" className="btn btn-ghost" onClick={() => openForm(n.id)}>
                        Message
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        ))
      )}
    </div>
  );
}