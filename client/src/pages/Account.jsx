import { useEffect, useState } from 'react';
import api from '../api/api';
import { useAuth } from '../context/AuthContext';
import Avatar from '../components/Avatar';
import FileUpload from '../components/FileUpload';

export default function Account() {
  const { user, updateUser } = useAuth();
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
    </div>
  );
}
