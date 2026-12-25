const { test } = require('node:test');
const assert = require('node:assert/strict');
const { summarize } = require('../lib/shift-close');
const { computeTotals } = require('../lib/pricing');

function sale(id, day, mode, status = 'completed', cancelledAt) {
  const items = [{ price: 100, qty: 1, hsn: '1006' }];
  return { id, date: day, paymentMode: mode, status, cancelledAt, items, ...computeTotals(items) };
}

test('shift close preserves a prior sale and flags its cancellation on the day it happened', () => {
  const db = { orders: [sale(1, '31/01/2026', 'cash', 'cancelled', '01/02/2026')] };
  const originalDay = summarize(db, '2026-01-31');
  assert.equal(originalDay.channels.cash.expected, 105);
  assert.deepEqual(originalDay.exceptions, []);
  const cancellationDay = summarize(db, '2026-02-01');
  assert.equal(cancellationDay.channels.cash.expected, 0);
  assert.deepEqual(cancellationDay.exceptions, [{ kind: 'cancellation', orderId: 1, mode: 'cash', amount: 105 }]);
});

test('shift close separates credit and collections, with pending and GST-only exceptions visible', () => {
  const db = {
    orders: [
      sale(1, '31/01/2026', 'cash'),
      { ...sale(2, '31/01/2026', 'khata', 'pending'), tax: 4.99 },
      sale(3, '31/01/2026', 'upi', 'cancelled', '31/01/2026')
    ],
    settlements: [
      { id: 10, date: '31/01/2026', mode: 'cash', amount: 0.01 },
      { id: 11, date: '31/01/2026', mode: 'upi', amount: 20 },
      { id: 12, date: '31/01/2026', mode: 'neft', amount: 10 },
      { id: 13, date: '01/02/2026', mode: 'cash', amount: 99 }
    ]
  };
  const result = summarize(db, '2026-01-31');
  assert.equal(result.creditIssued, 105);
  assert.equal(result.creditCollected, 30.01);
  assert.equal(result.pending, 1);
  assert.equal(result.activeOrders, 2);
  assert.equal(result.latestActivity, '2026-02-01');
  assert.deepEqual(result.channels.cash, { fromOrders: 105, fromSettlements: 0.01, expected: 105.01 });
  assert.deepEqual(result.channels.upi, { fromOrders: 0, fromSettlements: 20, expected: 20 });
  assert.deepEqual(result.channels.other, { fromOrders: 0, fromSettlements: 10, expected: 10 });
  assert.deepEqual(result.exceptions, [
    { kind: 'invoice', orderId: 2, totalDelta: 0, taxDelta: 0.01, discountDelta: 0 },
    { kind: 'cancellation', orderId: 3, mode: 'upi', amount: 105 }
  ]);
  assert.equal(result.activity.length, 5);
  assert.match(summarize(db, '2026-02-31').error, /valid trading date/);
});

test('coupon allocation, taxable values, GST split, and line totals reconcile to a paise', () => {
  const items = ['1006', '0405', '0902'].map(hsn => ({ price: 0.07, qty: 1, hsn }));
  const totals = computeTotals(items, 'WELCOME');
  assert.equal(totals.discount, 0.01);
  assert.deepEqual(totals.lines.map(line => line.discount), [0, 0.01, 0]);
  assert.equal(totals.lines.reduce((sum, line) => sum + Math.round(line.net * 100), 0), Math.round(totals.total * 100));
  assert.equal(Math.round(totals.cgst * 100) + Math.round(totals.sgst * 100), Math.round(totals.tax * 100));
});
