const assert = require('node:assert/strict');

async function verify() {
  const target = new URL(process.argv[2] || 'https://example.invalid');
  const local = target.hostname === 'localhost' && process.argv.includes('--local');
  assert.ok(local || target.protocol === 'https:', 'Provide an HTTPS demo URL');
  assert.ok(local || /^[a-z0-9]+\.lambda-url\.[a-z0-9-]+\.on\.aws$|^[a-z0-9-]+\.vercel\.app$/.test(target.hostname), 'Provide the ShopLedger demo URL');
  const origin = target.origin;

  async function request(path, { cookie, body, status = 200 } = {}) {
    const headers = {};
    if (cookie) headers.Cookie = [...cookie.values()].join('; ');
    if (body !== undefined) {
      headers.Origin = local ? 'https://' + target.host : origin;
      headers['Content-Type'] = 'application/json';
    }
    const reply = await fetch(origin + path, {
      method: body === undefined ? 'GET' : 'POST',
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      redirect: 'error',
      signal: AbortSignal.timeout(15000)
    });
    const text = await reply.text();
    assert.equal(reply.status, status, path + ' returned ' + reply.status);
    if (cookie) {
      for (const value of reply.headers.getSetCookie()) {
        const pair = value.split(';')[0];
        const name = pair.slice(0, pair.indexOf('='));
        if (/; Max-Age=0(?:;|$)/i.test(value)) cookie.delete(name);
        else cookie.set(name, pair);
      }
    }
    return { text, headers: reply.headers };
  }
  const json = async (path, options) => JSON.parse((await request(path, options)).text);

  async function openDemo() {
    const home = await request('/');
    assert.match(home.text, /data-hosted-demo/);
    const cookie = home.headers.getSetCookie().find(value => value.startsWith('__Host-shopledger-demo='));
    assert.ok(cookie && cookie.includes('Secure') && cookie.includes('HttpOnly'), 'Missing protected demo session cookie');
    return new Map([['__Host-shopledger-demo', cookie.split(';')[0]]]);
  }

  assert.deepEqual(await json('/healthz'), { status: 'ok', mode: 'demo' });
  await request('/js/shift-close.js');
  const visitorA = await openDemo();
  const visitorB = await openDemo();
  assert.notDeepEqual(visitorA, visitorB);
  const first = { cookie: visitorA };
  const second = { cookie: visitorB };
  const baseline = await json('/api/reports/shift-close', first);
  assert.equal(baseline.channels.cash.expected, 1207.08);
  assert.equal(baseline.channels.upi.expected, 692.15);
  assert.equal(baseline.creditIssued, 165.20);
  assert.equal(baseline.exceptions[0].kind, 'cancellation');
  const receipt = await request('/orders/1009/invoice', first);
  assert.match(receipt.text, /₹1207\.08/);

  const { customers } = await json('/api/customers', first);
  assert.ok(customers.every(customer => /^Demo Customer /.test(customer.name) && !customer.phone && !customer.gstin));
  await request('/api/admin/export', { ...first, status: 403 });
  const pending = await json('/api/orders', {
    ...first, status: 201, body: { items: [{ id: 8, qty: 1 }], customerId: customers[0].id, paymentMode: 'khata' }
  });
  const a = await json('/api/reports/shift-close', first);
  const b = await json('/api/reports/shift-close', second);
  assert.equal(a.creditIssued, 330.40);
  assert.equal(b.creditIssued, 165.20);
  await request('/orders/' + pending.id + '/invoice', { ...second, status: 404 });
  await json('/api/customers/' + customers[0].id + '/settle', {
    ...first, status: 201, body: { amount: '1.01', mode: 'upi' }
  });
  await json('/api/orders/' + pending.id + '/cancel', { ...first, body: {} });
  const settled = await json('/api/reports/shift-close', first);
  assert.equal(settled.creditIssued, 165.20);
  assert.equal(settled.channels.upi.expected, 693.16);
  assert.equal((await json('/api/reports/shift-close', second)).channels.upi.expected, 692.15);
  await json('/api/demo/reset', { ...first, body: {} });
  assert.equal((await json('/api/reports/shift-close', first)).channels.upi.expected, 692.15);
  console.log('Live HTTPS, demo assets, invoice, billing, Khata, cancellation, disabled export and visitor isolation passed.');
}

verify().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
