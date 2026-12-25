const { populate } = require('../scripts/demo-scenario');
const store = require('../lib/store');
const fixture = require('../data/db.json');

exports.sanitizeFixture = function () {
  const data = structuredClone(fixture);
  const names = new Map();
  for (const customer of data.customers) {
    const name = 'Demo Customer ' + customer.id;
    names.set(customer.id, name);
    customer.name = name;
    customer.phone = '';
    customer.gstin = '';
  }
  for (const order of data.orders) order.customer = names.get(order.customerId) || 'Demo Walk-in';
  for (const payment of data.settlements) {
    payment.customerName = names.get(payment.customerId) || 'Demo Customer';
    payment.note = 'Sample payment';
  }
  data.auditLog = [];
  return data;
};

exports.buildDemoFixture = async function (request) {
  const data = exports.sanitizeFixture();
  await store.withRequestStore({ data }, () => populate(request));
  return data;
};
