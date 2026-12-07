import { useEffect, useState } from 'react';
import api from '../api/api';
import { useAuth } from '../context/AuthContext';
import Avatar from '../components/Avatar';
import FileUpload from '../components/FileUpload';
import { useNavigate, Link } from 'react-router-dom';

export default function Account() {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();
  const [delPassword, setDelPassword] = useState('');
  const [privMsg, setPrivMsg] = useState('');
  const [privError, setPrivError] = useState('');
  const [form, setForm] = useState({ name: user.name || '', phone: '', avatar: user.avatar || '' });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/account/me')
      .then((res) => setForm({ name: res.data.name || '', phone: res.data.phone || '', avatar: res.data.avatar || '' }))
      .catch(() => {});
  }, []);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setMsg('');
    setSaving(true);
    try {
      const res = await api.put('/account/me', form);
      updateUser({ name: res.data.name, avatar: res.data.avatar });
      setMsg('Your account was saved.');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save');
    } finally {
      setSaving(false);
    }
  }

  async function downloadData() {
    setPrivError('');
    setPrivMsg('');
    try {
      const res = await api.get('/account/export', { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'eventsphere-my-data.json';
      a.click();
      URL.revokeObjectURL(url);
      setPrivMsg('Your data was downloaded.');
    } catch (err) {
      setPrivError('Could not download your data');
    }
  }

  async function deleteAccount(e) {
    e.preventDefault();
    setPrivError('');
    setPrivMsg('');
    if (!window.confirm('Delete your account and all data linked to it? This cannot be undone.')) return;
    try {
      await api.delete('/account/me', { data: { password: delPassword } });
      logout();
      navigate('/');
    } catch (err) {
      setPrivError(err.response?.data?.message || 'Could not delete the account');
    }
  }

  return (
    <div className="wrap" style={{ padding: '2.5rem 20px', maxWidth: 640 }}>
      <h2 style={{ fontSize: '2rem' }}>My account</h2>
      <p style={{ color: 'var(--muted)', marginTop: 0 }}>Your name and profile picture are shown across EventSphere.</p>

      <form className="card" onSubmit={handleSubmit} style={{ marginTop: 20 }}>
        <div className="account-head">
          <Avatar src={form.avatar} name={form.name} size={96} />
          <div>
            <FileUpload
              label="Profile picture"
              accept="image/png,image/jpeg,image/webp"
              hint="PNG, JPG or WEBP, up to 2 MB. Click Save after uploading."
              onUploaded={(f) => setForm((prev) => ({ ...prev, avatar: f.url }))}
            />
            {form.avatar && (
              <button type="button" className="doc-remove" onClick={() => setForm({ ...form, avatar: '' })}>
                Remove picture
              </button>
            )}
          </div>
        </div>

        <label htmlFor="name">Name</label>
        <input id="name" name="name" value={form.name} onChange={handleChange} required maxLength={80} />

        <label htmlFor="phone">Phone (optional)</label>
        <input id="phone" name="phone" value={form.phone} onChange={handleChange} maxLength={30} />

        <label htmlFor="email">Email</label>
        <input id="email" value={user.email || ''} disabled />

        <label htmlFor="role">Role</label>
        <input id="role" value={user.role} disabled style={{ textTransform: 'capitalize' }} />

        {error && <p className="error">{error}</p>}
        {msg && <p className="success">{msg}</p>}

        <button className="btn btn-red" type="submit" disabled={saving} style={{ marginTop: 18 }}>
          {saving ? 'Saving...' : 'Save changes'}
        </button>
      </form>

      <section className="card" style={{ marginTop: 20 }} aria-labelledby="privacy-h">
        <h3 id="privacy-h" style={{ marginTop: 0 }}>Your data</h3>
        <p style={{ color: 'var(--muted)' }}>
          You control your information. Read the <Link to="/privacy">Privacy Policy</Link>.
        </p>
        <button type="button" className="btn" onClick={downloadData}>Download my data</button>

        {user.role !== 'admin' && (
          <form onSubmit={deleteAccount} style={{ marginTop: 24 }}>
            <label htmlFor="del-pass">Delete my account (enter your password)</label>
            <input id="del-pass" type="password" value={delPassword} onChange={(e) => setDelPassword(e.target.value)} required />
            <button type="submit" className="btn btn-red" style={{ marginTop: 12 }}>Delete my account</button>
          </form>
        )}
        {privError && <p className="error" role="alert">{privError}</p>}
        {privMsg && <p className="success" role="status">{privMsg}</p>}
      </section>
    </div>
  );
}
