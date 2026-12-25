const { once } = require('node:events');
const { mkdtempSync, rmSync, rmdirSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');

const scratch = mkdtempSync(join(tmpdir(), 'shopledger-demo-'));
process.env.SHOPLEDGER_DB = join(scratch, 'db.json');
process.env.SHOPLEDGER_ADMIN_KEY = '';
const app = require('../server');
const server = app.listen(0, '127.0.0.1');

server.once('close', () => {
  rmSync(process.env.SHOPLEDGER_DB, { force: true });
  rmdirSync(scratch);
});
process.once('SIGINT', () => server.close());
process.once('SIGTERM', () => server.close());

async function demo() {
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port;
  async function request(path, body) {
    const response = await fetch(base + '/api' + path, body === undefined ? {} : {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    });
    const result = await response.json();
    if (!response.ok) throw new Error(path + ' ' + response.status + ' ' + result.error);
    return result;
  }

  const { customers } = await request('/customers');
  const customerId = customers[0].id;
  const line = id => ({ id, qty: 1 });
  await request('/orders', { items: [line(1), line(6), line(8)], coupon: 'SAVE10' });
  await request('/orders', { items: [line(1)], paymentMode: 'upi' });
  await request('/orders', { items: [line(8)], paymentMode: 'khata', customerId, status: 'pending' });
  await request('/customers/' + customerId + '/settle', { amount: '20.15', mode: 'upi' });
  const voided = await request('/orders', { items: [line(8)] });
  await request('/orders/' + voided.id + '/cancel', {});

  const close = await request('/reports/shift-close');
  console.log('Open ' + base + '/#close');
  console.log('Enter observed cash ' + close.channels.cash.expected.toFixed(2) + ' and UPI ' + (close.channels.upi.expected - 0.01).toFixed(2) + '.');
  console.log('This demo runs against a disposable local database. Press Ctrl+C to stop.');
}

demo().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
  server.close();
});
