// Sends email only when nodemailer is installed and SMTP settings are in .env.
// Otherwise sendMail() returns false and the caller falls back (for example the reset link on screen in development).
let nodemailer = null;
try { nodemailer = require('nodemailer'); } catch (err) { /* optional */ }

let transporter = null;
function getTransporter() {
  if (!nodemailer || !process.env.SMTP_HOST) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === 'true',
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined
    });
  }
  return transporter;
}

async function sendMail({ to, subject, text }) {
  const t = getTransporter();
  if (!t) return false;
  try {
    await t.sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, to, subject, text });
    return true;
  } catch (err) {
    console.error('sendMail failed:', err.message);
    return false;
  }
}

module.exports = { sendMail };
