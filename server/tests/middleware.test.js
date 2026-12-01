// Chalane ke liye: cd server && npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'test_secret';
const { protect, allowRoles } = require('../middleware/auth');

// Fake req/res bana kar middleware chalata hai
function run(middleware, req) {
  return new Promise((resolve) => {
    const res = {
      statusCode: 200,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(body) {
        resolve({ nexted: false, status: this.statusCode, body });
      }
    };
    middleware(req, res, () => resolve({ nexted: true, req }));
  });
}

function tokenFor(payload, options) {
  return jwt.sign(payload, process.env.JWT_SECRET, options);
}

test('protect: no token gives 401', async () => {
  const out = await run(protect, { headers: {} });
  assert.equal(out.nexted, false);
  assert.equal(out.status, 401);
});

test('protect: token signed with another secret gives 401', async () => {
  const bad = jwt.sign({ id: '1', role: 'admin' }, 'some_other_secret');
  const out = await run(protect, { headers: { authorization: 'Bearer ' + bad } });
  assert.equal(out.status, 401);
  assert.equal(out.body.message, 'Invalid or expired token');
});

test('protect: expired token gives 401', async () => {
  const old = tokenFor({ id: '1', role: 'admin' }, { expiresIn: -10 });
  const out = await run(protect, { headers: { authorization: 'Bearer ' + old } });
  assert.equal(out.status, 401);
});

test('protect: valid token passes and sets req.user', async () => {
  const good = tokenFor({ id: 'u1', role: 'exhibitor' }, { expiresIn: '1h' });
  const out = await run(protect, { headers: { authorization: 'Bearer ' + good } });
  assert.equal(out.nexted, true);
  assert.equal(out.req.user.id, 'u1');
  assert.equal(out.req.user.role, 'exhibitor');
});

test('allowRoles: admin only route blocks an exhibitor with 403', async () => {
  const out = await run(allowRoles('admin'), { user: { role: 'exhibitor' } });
  assert.equal(out.status, 403);
});

test('allowRoles: admin only route lets an admin through', async () => {
  const out = await run(allowRoles('admin'), { user: { role: 'admin' } });
  assert.equal(out.nexted, true);
});

test('allowRoles: accepts any of several roles', async () => {
  const mw = allowRoles('exhibitor', 'admin');
  assert.equal((await run(mw, { user: { role: 'admin' } })).nexted, true);
  assert.equal((await run(mw, { user: { role: 'exhibitor' } })).nexted, true);
  assert.equal((await run(mw, { user: { role: 'attendee' } })).status, 403);
});
