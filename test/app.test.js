const { test } = require('node:test');
const assert = require('node:assert/strict');
const { mkdtempSync, readFileSync, rmSync, rmdirSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { once } = require('node:events');
const config = require('../config');

test('HTTP checkout, invoices, credit payments, cancellation, and shift close', async t => {
  const scratch = mkdtempSync(join(tmpdir(), 'shopledger-test-'));
  process.env.SHOPLEDGER_DB = join(scratch, 'db.json');
  const seedPath = join(__dirname, '..', 'data', 'db.json');
  const seed = readFileSync(seedPath);
  const app = require('../server');
  const server = app.listen(0, '127.0.0.1');
  t.after(async () => {
    await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    rmSync(process.env.SHOPLEDGER_DB, { force: true });
    rmdirSync(scratch);
    assert.deepEqual(readFileSync(seedPath), seed);
  });
  await once(server, 'listening');
  const url = 'http://127.0.0.1:' + server.address().port;

  async function json(resource, expectedStatus = 200, body) {
    const response = await fetch(url + '/api' + resource, body === undefined ? {} : {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    });
    assert.equal(response.status, expectedStatus, resource);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    return response.json();
  }

  const homepage = await fetch(url);
  assert.equal(homepage.status, 200);
  assert.match(await homepage.text(), /Shift Close/);
  assert.equal((await fetch(url + '/api/admin/export')).status, 403);
  assert.equal((await fetch(url + '/orders/999999/invoice')).status, 404);
  const reconciliation = await json('/reports/gst-reconciliation');
  assert.equal(reconciliation.totalChecked, 8);
  assert.equal(reconciliation.mismatchCount, 0);
  assert.deepEqual((await json('/orders?from=2022-01-01&to=2022-01-31')).map(order => order.id), [1004, 1003, 1002]);
  await json('/reports/shift-close?date=2026-02-31', 400);

  const products = await json('/products');
  const product = products.find(entry => entry.id === 1);
  const items = [{ id: product.id, qty: 1 }, { id: 2, qty: 1 }];
  const customer = (await json('/customers')).customers[0];
  const closePath = '/reports/shift-close';
  assert.deepEqual((await json(closePath)).activity, []);

  const before = readFileSync(process.env.SHOPLEDGER_DB);
  await json('/orders', 400, { items: [{ id: 1, qty: 1.5 }] });
  await json('/orders', 400, { items, status: 'cancelled' });
  await json('/orders', 409, { items: [{ id: product.id, qty: product.sellable }, { id: product.id, qty: 1 }] });
  await json('/customers/' + customer.id + '/settle', 400, { amount: 'not an amount', mode: 'cash' });
  assert.deepEqual(readFileSync(process.env.SHOPLEDGER_DB), before);

  const preview = await json('/pricing/preview', 200, { items, coupon: 'SAVE10' });
  const cash = await json('/orders', 201, { items, coupon: 'SAVE10', customer: 'Corner <East> & Co.' });
  assert.equal(cash.total, 760.73);
  assert.equal(cash.total, preview.totals.total);
  const invoicePath = url + '/orders/' + cash.id + '/invoice';
  const originalInvoice = await (await fetch(invoicePath)).text();
  assert.match(originalInvoice, /Corner &lt;East&gt; &amp; Co\./);
  assert.match(originalInvoice, /₹760\.73/);
  const savedRate = config.tax.hsnSlabs['1006'];
  config.tax.hsnSlabs['1006'] = 18;
  try {
    assert.equal(await (await fetch(invoicePath)).text(), originalInvoice);
  } finally {
    config.tax.hsnSlabs['1006'] = savedRate;
  }

  const upi = await json('/orders', 201, { items, paymentMode: 'upi' });
  const credit = await json('/orders', 201, { items, paymentMode: 'khata', customerId: customer.id, status: 'pending' });
  const settlement = await json('/customers/' + customer.id + '/settle', 201, { amount: '20.15', mode: 'upi' });
  assert.equal(settlement.settlement.amount, 20.15);
  assert.equal(settlement.customer.balance, Math.round((customer.balance + credit.total - 20.15) * 100) / 100);

  const fullSale = await json('/orders', 201, { items: [{ id: product.id, qty: product.sellable - 3 }], paymentMode: 'cash' });
  assert.equal((await json('/products')).find(entry => entry.id === product.id).sellable, 0);
  await json('/orders/' + fullSale.id + '/cancel', 200, {});
  await json('/orders/' + fullSale.id + '/cancel', 400, {});
  const restored = (await json('/products')).find(entry => entry.id === product.id);
  assert.equal(restored.sellable, product.sellable - 3);
  assert.equal(restored.reserved, product.reserved);
  assert.deepEqual((await json(closePath)).channels, {
    cash: { fromOrders: cash.total, fromSettlements: 0, expected: cash.total },
    upi: { fromOrders: upi.total, fromSettlements: 20.15, expected: 865.40 },
    other: { fromOrders: 0, fromSettlements: 0, expected: 0 }
  });
  const shift = await json(closePath);
  assert.equal(shift.creditIssued, credit.total);
  assert.equal(shift.creditCollected, 20.15);
  assert.equal(shift.pending, 1);
  assert.deepEqual(shift.exceptions, [{ kind: 'cancellation', orderId: fullSale.id, mode: 'cash', amount: fullSale.total }]);

  await json('/orders/' + credit.id + '/cancel', 200, {});
  const updatedCustomer = (await json('/customers')).customers.find(entry => entry.id === customer.id);
  assert.equal(updatedCustomer.balance, Math.round((customer.balance - 20.15) * 100) / 100);
  assert.equal((await json(closePath)).creditIssued, 0);
});
