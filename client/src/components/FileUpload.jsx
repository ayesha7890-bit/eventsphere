import { useState } from 'react';
import api from '../api/api';

// File chuno, server par upload hoti hai, phir onUploaded({ url, name }) chalta hai
export default function FileUpload({ label, accept, hint, onUploaded }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleChange(e) {
    const file = e.target.files[0];
    if (!file) return;
    setError('');
    setBusy(true);
    try {
      const body = new FormData();
      body.append('file', file);
      const res = await api.post('/uploads', body);
      onUploaded(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Upload failed');
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  }

  return (
    <div className="upload">
      <label>{label}</label>
      <input
        type="file"
        accept={accept || 'image/png,image/jpeg,image/webp,application/pdf'}
        onChange={handleChange}
        disabled={busy}
      />
      {busy && <p className="sub-line">Uploading...</p>}
      {hint && !error && <p className="sub-line">{hint}</p>}
      {error && <p className="error">{error}</p>}
    </div>
  );
}
