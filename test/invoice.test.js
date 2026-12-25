const { test } = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');

const sample = {
  items: [{ name: 'Rice', hsn: '1006', price: 340, qty: 3 }],
  coupon: 'SAVE10',
  total: 963.90,
  tax: 45.90
};

test('characterization: an undiscounted 18% item still invoices correctly', () => {
  const result = invoice.computeInvoiceFigures({
    items: [{ name: 'Tea', hsn: '0902', price: 500, qty: 1 }]
  });
  assert.equal(result.tax, 90);
  assert.equal(result.total, 590);
  assert.equal(result.rows[0].gstPercent, 18);
});

test('invoice #1002 agrees with the 5% GST and discount charged at checkout', () => {
  const result = invoice.computeInvoiceFigures(sample);
  assert.equal(result.total, 963.90);
  assert.equal(result.tax, 45.90);
  assert.equal(result.discount, 102);
  assert.equal(result.rows[0].gstPercent, 5);
});

test('applies a capped discount before calculating mixed GST', () => {
  const result = invoice.computeInvoiceFigures({
    items: [
      { name: 'Rice', hsn: '1006', price: 1000, qty: 1 },
      { name: 'Ghee', hsn: '0405', price: 1000, qty: 1 },
      { name: 'Tea', hsn: '0902', price: 1000, qty: 1 }
    ],
    coupon: 'SAVE10'
  });
  assert.equal(result.discount, 150);
  assert.deepEqual(result.rows.map(row => row.lineTax), [47.50, 114, 171]);
  assert.equal(result.tax, 332.50);
  assert.equal(result.total, 3182.50);
});
