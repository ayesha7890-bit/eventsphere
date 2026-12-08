const express = require ('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const { requestLogger, errorHandler } = require('./middleware/logger');
require('dotenv').config();

// Zaroori settings na hon to server shuru hi na ho.
// Warna login ke baad har request par "Invalid or expired token" aata hai.
['MONGO_URI', 'JWT_SECRET'].forEach((key) => {
  if (!process.env[key]) {
    console.error('Missing ' + key + ' in server/.env. Copy .env.example to .env and fill it in.');
    process.exit(1);
  }
});
const PORT = process.env.PORT || 5000;

const app = express();
app.set('trust proxy', 1);

// Security headers. Uploaded logos dusre port (5173) se dikhte hain, isliye cross-origin allowed.
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

// Sirf apna frontend API use kar sakta hai
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173,http://127.0.0.1:5173').split(',');
app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: '1mb' }));
app.use(requestLogger);

// Rate limits: brute force aur spam se bachao
const tooMany = { message: 'Too many requests. Please try again later.' };
const apiLimiter = rateLimit({ windowMs: 60 * 1000, limit: 300, standardHeaders: 'draft-7', legacyHeaders: false, message: tooMany });
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  skipSuccessfulRequests: true, // sirf nakaam koshishen ginti hain
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many failed attempts. Please try again in 15 minutes.' }
});
app.use('/api', apiLimiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/auth/forgot-password', authLimiter);

// Upload ki hui files (logo, documents)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/expos', require('./routes/expos'));
app.use('/api/registrations', require('./routes/registrations'));
app.use('/api/profile', require('./routes/profile'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/exhibitor/booths', require('./routes/exhibitorBooths'));
app.use('/api/attendee', require('./routes/attendee'));
app.use('/api/messages', require('./routes/messages'));
app.use('/api/feedback', require('./routes/feedback'));
app.use('/api/support', require('./routes/support'));
app.use('/api/neighbours', require('./routes/neighbours'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/uploads', require('./routes/uploads'));
app.use('/api/account', require('./routes/account'));
app.use('/api/events', require('./routes/events'));

// For monitoring (uptime checkers can call this)
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', uptime: Math.round(process.uptime()), database: mongoose.connection.readyState === 1 ? 'connected' : 'not connected', liveConnections: require('./utils/realtime').connectionCount() });
});

app.get('/', (req, res) => {
  res.send('EventSphere API is running');
});

app.use(errorHandler);

process.on('unhandledRejection', (reason) => console.error('Unhandled rejection:', reason));

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log('MongoDB connected');
    app.listen(PORT, () => {
      console.log('Server running on port ' + PORT);
    });
  })
  .catch((err) => console.log('Connection error:', err.message));
