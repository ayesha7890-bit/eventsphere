const express = require('express');
const { protect } = require('../middleware/auth');
const { subscribe } = require('../utils/realtime');

const router = express.Router();

// The browser opens this once after login and keeps it open.
router.get('/', protect, (req, res) => {
  res.set({
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no' // stops proxies (nginx, Render) from holding the messages back
  });
  res.flushHeaders();
  res.write('retry: 5000\n\n');

  const unsubscribe = subscribe(req.user.id, res);
  // A comment line every 25 seconds keeps the connection from being closed as idle
  const beat = setInterval(() => res.write(': ping\n\n'), 25000);
  req.on('close', () => {
    clearInterval(beat);
    unsubscribe();
  });
});

module.exports = router;
