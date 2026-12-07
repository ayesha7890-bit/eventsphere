const test = require('node:test');
const assert = require('node:assert');
const { requestLogger, errorHandler } = require('../middleware/logger');

test('requestLogger logs method, path, status and never the query string', () => {
  const lines = [];
  const orig = console.log;
  console.log = (l) => lines.push(l);
  const listeners = {};
  const req = { method: 'GET', originalUrl: '/api/expos?token=secret', user: { id: 'u1' } };
  const res = { statusCode: 200, on: (e, f) => { listeners[e] = f; } };
  let called = false;
  const prev = process.env.NODE_ENV;
  process.env.NODE_ENV = 'development';
  requestLogger(req, res, () => { called = true; });
  listeners.finish();
  process.env.NODE_ENV = prev;
  console.log = orig;
  assert.ok(called);
  assert.match(lines[0], /GET \/api\/expos 200 \d+ms user=u1/);
  assert.ok(!lines[0].includes('secret'));
});

test('errorHandler hides internal details from the client', () => {
  const orig = console.error;
  console.error = () => {};
  let status; let body;
  const res = { headersSent: false, status(s) { status = s; return this; }, json(b) { body = b; } };
  errorHandler(new Error('db password is x'), { method: 'GET', originalUrl: '/x' }, res, () => {});
  console.error = orig;
  assert.strictEqual(status, 500);
  assert.deepStrictEqual(body, { message: 'Server error' });
});
