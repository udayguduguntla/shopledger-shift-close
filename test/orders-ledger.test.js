const test = require('node:test');
const assert = require('node:assert/strict');

const dates = require('../lib/dates');
const ledger = require('../lib/ledger');
const orders = require('../lib/orders');

const orderDb = {
  orders: [
    { id: 3, date: '15/03/2022' },
    { id: 2, date: '30/01/2022' },
    { id: 1, date: '28/12/2021' },
  ],
};

function makeLedgerDb() {
  return {
    customers: [{
      id: 1,
      name: 'Meera',
      openingBalance: 0,
      totalBilled: 2432.01,
      totalSettled: 1200,
      balance: 1232.01,
    }],
    settlements: [],
    nextSettlementId: 501,
  };
}

test('order history sorts trading dates newest first without mutating the records', () => {
  assert.deepEqual(orders.list(orderDb).map((order) => order.date), [
    '15/03/2022',
    '30/01/2022',
    '28/12/2021',
  ]);
  assert.deepEqual(orderDb.orders.map((order) => order.id), [3, 2, 1]);
});

test('January date-picker bounds exclude December and March', () => {
  const matches = orders.list(orderDb, { from: '2022-01-01', to: '2022-01-31' });
  assert.deepEqual(matches.map((order) => order.date), [
    '30/01/2022',
  ]);
});

test('trading dates normalize both input forms and reject impossible dates', () => {
  assert.equal(dates.normalizeDateKey(' 2022-01-30 '), '2022-01-30');
  assert.equal(dates.normalizeDateKey('30/01/2022'), '2022-01-30');
  assert.equal(dates.normalizeDateKey(''), '');
  assert.equal(dates.normalizeDateKey('29/02/2026'), '');
  assert.equal(dates.normalizeDateKey('29/02/2028'), '2028-02-29');
});

test('a numeric settlement of 500 leaves a balance of 732.01', () => {
  const db = makeLedgerDb();
  const result = ledger.recordSettlement(db, 1, 500, 'cash', 'Received at checkout');

  assert.equal(result.ok, true);
  assert.equal(db.customers[0].totalSettled, 1700);
  assert.equal(db.customers[0].balance, 732.01);
  assert.equal(result.customer, db.customers[0]);
  assert.deepEqual(db.settlements, [result.settlement]);
  assert.equal(result.settlement.id, 501);
  assert.equal(result.settlement.amount, 500);
  assert.equal(db.nextSettlementId, 502);
});

test('a string settlement from the browser adds to the customer total numerically', () => {
  const db = makeLedgerDb();
  const result = ledger.recordSettlement(db, 1, '500');

  assert.equal(result.ok, true);
  assert.equal(db.customers[0].totalSettled, 1700);
  assert.equal(db.customers[0].balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('invalid settlement amounts are rejected without mutation', () => {
  for (const amount of [0, -500, 'invalid', '0.001', null, true, Infinity]) {
    const db = makeLedgerDb();
    const result = ledger.recordSettlement(db, 1, amount);

    assert.equal(result.ok, false);
    assert.match(result.error, /positive settlement amount/);
    assert.deepEqual(db, makeLedgerDb());
  }
});
