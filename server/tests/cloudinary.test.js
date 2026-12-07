const test = require('node:test');
const assert = require('node:assert');
const crypto = require('crypto');

test('not enabled without CLOUDINARY_URL, and rejects a malformed one', () => {
  delete process.env.CLOUDINARY_URL;
  const c = require('../utils/cloudinary');
  assert.strictEqual(c.enabled(), false);
  process.env.CLOUDINARY_URL = 'nonsense';
  assert.strictEqual(c.enabled(), false);
});

test('uploadBuffer sends a signed request and returns the secure url', async () => {
  process.env.CLOUDINARY_URL = 'cloudinary://KEY123:SECRET456@democloud';
  const c = require('../utils/cloudinary');
  assert.deepStrictEqual(c.config(), { apiKey: 'KEY123', apiSecret: 'SECRET456', cloud: 'democloud' });

  const realFetch = global.fetch;
  let seen;
  global.fetch = async (url, opts) => {
    seen = { url, body: opts.body };
    return { ok: true, json: async () => ({ secure_url: 'https://res.cloudinary.com/democloud/image/upload/x.png' }) };
  };
  try {
    const url = await c.uploadBuffer(Buffer.from('abc'), 'image/png');
    assert.strictEqual(url, 'https://res.cloudinary.com/democloud/image/upload/x.png');
    assert.strictEqual(seen.url, 'https://api.cloudinary.com/v1_1/democloud/auto/upload');
    const ts = seen.body.get('timestamp');
    const expected = crypto.createHash('sha1').update('folder=eventsphere&timestamp=' + ts + 'SECRET456').digest('hex');
    assert.strictEqual(seen.body.get('signature'), expected);
    assert.strictEqual(seen.body.get('api_key'), 'KEY123');
    assert.ok(!seen.body.has('api_secret'), 'the secret must never be sent');
  } finally {
    global.fetch = realFetch;
    delete process.env.CLOUDINARY_URL;
  }
});

test('uploadBuffer reports Cloudinary errors', async () => {
  process.env.CLOUDINARY_URL = 'cloudinary://K:S@c';
  const c = require('../utils/cloudinary');
  const realFetch = global.fetch;
  global.fetch = async () => ({ ok: false, json: async () => ({ error: { message: 'Invalid Signature' } }) });
  try {
    await assert.rejects(() => c.uploadBuffer(Buffer.from('a'), 'image/png'), /Invalid Signature/);
  } finally {
    global.fetch = realFetch;
    delete process.env.CLOUDINARY_URL;
  }
});
