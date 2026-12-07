const test = require('node:test');
const assert = require('node:assert');
const { subscribe, push, connectionCount } = require('../utils/realtime');

function fakeRes() {
  const chunks = [];
  return { chunks, write(c) { chunks.push(c); } };
}

test('push reaches only the subscribed user', () => {
  const a = fakeRes();
  const b = fakeRes();
  const offA = subscribe('u1', a);
  const offB = subscribe('u2', b);
  push('u1', 'notification', { title: 'Hi' });
  assert.strictEqual(a.chunks.length, 1);
  assert.match(a.chunks[0], /^event: notification\ndata: \{"title":"Hi"\}\n\n$/);
  assert.strictEqual(b.chunks.length, 0);
  offA();
  offB();
});

test('a user with two tabs gets the message in both', () => {
  const a = fakeRes();
  const b = fakeRes();
  const offA = subscribe('u3', a);
  const offB = subscribe('u3', b);
  push(['u3'], 'notification');
  assert.strictEqual(a.chunks.length, 1);
  assert.strictEqual(b.chunks.length, 1);
  offA();
  offB();
});

test('unsubscribe stops delivery and frees the connection', () => {
  const a = fakeRes();
  const before = connectionCount();
  const off = subscribe('u4', a);
  assert.strictEqual(connectionCount(), before + 1);
  off();
  push('u4', 'notification');
  assert.strictEqual(a.chunks.length, 0);
  assert.strictEqual(connectionCount(), before);
});

test('push to nobody does not throw', () => {
  assert.doesNotThrow(() => push(['ghost', null, undefined], 'notification'));
});
