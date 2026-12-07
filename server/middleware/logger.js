// Simple request log: time, method, path, status, duration, user. No extra package needed.
// Slow requests (over 1 second) are marked so they are easy to find.
function requestLogger(req, res, next) {
  if (process.env.NODE_ENV === 'test') return next();
  const start = process.hrtime.bigint();
  res.on('finish', () => {
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    const path = req.originalUrl.split('?')[0];
    const slow = ms > 1000 ? ' SLOW' : '';
    const line = new Date().toISOString() + ' ' + req.method + ' ' + path + ' ' + res.statusCode + ' ' + ms.toFixed(0) + 'ms user=' + (req.user ? req.user.id : '-') + slow;
    if (res.statusCode >= 500) console.error(line);
    else console.log(line);
  });
  next();
}

// Last stop for errors nobody caught: log it and send a clean reply
function errorHandler(err, req, res, next) { // eslint-disable-line no-unused-vars
  console.error(new Date().toISOString() + ' ERROR ' + req.method + ' ' + req.originalUrl + ' ' + (err && err.stack ? err.stack : err));
  if (res.headersSent) return;
  res.status(err && err.status ? err.status : 500).json({ message: err && err.status && err.status < 500 ? err.message : 'Server error' });
}

module.exports = { requestLogger, errorHandler };
