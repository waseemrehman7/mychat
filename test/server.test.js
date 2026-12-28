const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { app, validateMessages } = require('../server');

test('validates chat messages', () => {
  assert.deepEqual(validateMessages([{ role: 'user', content: 'hello' }]), [{ role: 'user', content: 'hello' }]);
  for (const malformed of [null, {}, '', [null], [{ role:'system', content:'x' }], [{ role:'user', content: {} }], [{ role:'user', content:' '.repeat(2) }], [{ role:'user', content:'x'.repeat(1001) }], [{ role:'assistant', content:'x' }]]) {
    assert.equal(validateMessages(malformed), null);
  }
});

test('rejects malformed requests and keeps model errors private', async () => {
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  const previous = { fetch: global.fetch, key: process.env.GROQ_API_KEY, model: process.env.MODEL };
  const clientFetch = global.fetch;
  const url = 'http://127.0.0.1:' + server.address().port + '/api/chat';
  const headers = { 'Content-Type': 'application/json' };
  try {
    const post = body => clientFetch(url, { method: 'POST', headers, body: JSON.stringify(body) });
    assert.equal((await post({ messages: {} })).status, 400);
    assert.equal((await post({ messages: [null] })).status, 400);
    assert.equal((await clientFetch(url, { method: 'POST', headers, body: '{' })).status, 400);
    const badHostStatus = await new Promise((resolve, reject) => {
      const request = http.request(url, { method: 'POST', headers: { Host: 'invalid.test', ...headers } }, response => {
        response.resume();
        resolve(response.statusCode);
      });
      request.on('error', reject);
      request.end('{}');
    });
    assert.equal(badHostStatus, 403);

    // Stub the provider: do not send real messages or spend API quota.
    process.env.GROQ_API_KEY = 'synthetic-test-key';
    process.env.MODEL = 'test-model';
    global.fetch = async () => ({ ok: false, status: 401, json: async () => ({ error: { message: 'private upstream diagnostic' } }) });
    const bad = await post({ messages: [{ role: 'user', content: 'hello' }] });
    assert.equal(bad.status, 502);
    assert.doesNotMatch(await bad.text(), /private upstream diagnostic/);

    global.fetch = async () => ({ ok: true, json: async () => ({ choices: [{ message: { content: 'mock reply' } }] }) });
    const good = await post({ messages: [{ role: 'user', content: 'hello' }] });
    assert.equal(good.status, 200);
    assert.deepEqual(await good.json(), { reply: 'mock reply' });
  } finally {
    global.fetch = previous.fetch;
    if (previous.key === undefined) delete process.env.GROQ_API_KEY; else process.env.GROQ_API_KEY = previous.key;
    if (previous.model === undefined) delete process.env.MODEL; else process.env.MODEL = previous.model;
    await new Promise(resolve => server.close(resolve));
  }
});
