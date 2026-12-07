// Cloud storage for uploads (Cloudinary free plan). Used when CLOUDINARY_URL is set in .env,
// for example on Render, where files saved on the server disk disappear at every restart.
// No extra package: we call Cloudinary's upload API directly with a signed request.
const crypto = require('crypto');

function config() {
  const url = process.env.CLOUDINARY_URL; // cloudinary://API_KEY:API_SECRET@CLOUD_NAME
  if (!url) return null;
  const m = /^cloudinary:\/\/([^:]+):([^@]+)@(.+)$/.exec(url.trim());
  return m ? { apiKey: m[1], apiSecret: m[2], cloud: m[3] } : null;
}

const enabled = () => config() !== null;

async function uploadBuffer(buffer, mimetype, folder = 'eventsphere') {
  const c = config();
  if (!c) throw new Error('Cloudinary is not configured');
  const timestamp = String(Math.floor(Date.now() / 1000));
  // The signature covers the fields we send (sorted by name) plus the secret
  const signature = crypto.createHash('sha1').update('folder=' + folder + '&timestamp=' + timestamp + c.apiSecret).digest('hex');

  const form = new FormData();
  form.append('file', new Blob([buffer], { type: mimetype }), 'upload');
  form.append('api_key', c.apiKey);
  form.append('timestamp', timestamp);
  form.append('folder', folder);
  form.append('signature', signature);

  const res = await fetch('https://api.cloudinary.com/v1_1/' + c.cloud + '/auto/upload', { method: 'POST', body: form });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.secure_url) {
    throw new Error((data.error && data.error.message) || 'Cloud upload failed');
  }
  return data.secure_url;
}

module.exports = { enabled, uploadBuffer, config };
