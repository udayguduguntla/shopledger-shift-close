const assert = require('node:assert/strict');
const { test } = require('node:test');
const { GetItemCommand, PutItemCommand } = require('@aws-sdk/client-dynamodb');
const { createHandler } = require('../cloud/handler');
const { createSessionStore } = require('../cloud/session-store');

const domain = 'test.lambda-url.us-east-1.on.aws';
const origin = 'https://' + domain;

function event(path, { cookie, body, method = body ? 'POST' : 'GET', requestOrigin = origin } = {}) {
  const url = new URL(path, origin);
  return {
    version: '2.0', rawPath: url.pathname, rawQueryString: url.search.slice(1),
    requestContext: { domainName: domain, http: { method, path: url.pathname, sourceIp: '127.0.0.1' } },
    headers: { host: domain, origin: requestOrigin, 'content-type': 'application/json' },
    cookies: cookie ? [cookie] : undefined,
    body: body ? JSON.stringify(body) : undefined,
    isBase64Encoded: false
  };
}

function databaseDouble() {
  const items = new Map();
  return {
    items,
    async send(command) {
      const input = command.input;
      assert.equal(input.TableName, 'shopledger-test');
      if (command instanceof GetItemCommand) {
        assert.equal(input.ConsistentRead, true);
        return { Item: items.get(input.Key.id.S) };
      }
      assert.ok(command instanceof PutItemCommand);
      const key = input.Item.id.S;
      const existing = items.get(key);
      const condition = input.ConditionExpression;
      const values = input.ExpressionAttributeValues;
      const succeeds = condition === 'attribute_not_exists(id)' ? !existing
        : existing?.version.N === values[':previousVersion'].N && Number(existing.expiresAt.N) > Number(values[':now'].N);
      if (!succeeds) throw Object.assign(new Error('Test condition conflict'), { name: 'ConditionalCheckFailedException' });
      items.set(key, input.Item);
      return {};
    }
  };
}

test('Lambda URL handles unauthenticated demo browsing with independent disposable sessions', async () => {
  let now = Date.now();
  const database = databaseDouble();
  const handler = createHandler(createSessionStore(database, 'shopledger-test'), { now: () => now });
  const send = (path, options) => handler(event(path, options), {});
  const data = async (path, options, status = 200) => {
    const result = await send(path, options);
    assert.equal(result.statusCode, status, result.body);
    return JSON.parse(result.body);
  };
  const cookieFrom = result => result.cookies[0].split(';')[0];

  assert.deepEqual(await data('/healthz'), { status: 'ok', mode: 'demo' });
  const first = await send('/');
  assert.equal(first.statusCode, 200);
  assert.match(first.body, /data-hosted-demo/);
  assert.match(first.cookies[0], /Path=\/; Secure; HttpOnly; SameSite=Lax/);
  assert.equal(first.headers['cache-control'], 'no-store');
  const visitorA = cookieFrom(first);
  const visitorB = cookieFrom(await send('/'));
  assert.notEqual(visitorA, visitorB);
  assert.match((await send('/js/shift-close.js')).body, /shiftCloseView/);
  const start = await data('/api/reports/shift-close', { cookie: visitorA });
  assert.equal(start.channels.cash.expected, 1207.08);
  assert.equal(start.channels.upi.expected, 692.15);
  assert.equal(start.creditIssued, 165.20);
  assert.equal(start.creditCollected, 20.15);
  assert.equal(start.exceptions[0].orderId, 1012);

  const staff = await data('/api/customers', { cookie: visitorA });
  assert.ok(staff.customers.every(customer => /^Demo Customer /.test(customer.name) && !customer.phone && !customer.gstin));
  assert.equal((await data('/api/reports/dashboard', { cookie: visitorA })).shop.gstin, 'DEMO');
  assert.match((await send('/orders/1002/invoice', { cookie: visitorA })).body, /ShopLedger Demo Store/);
  assert.equal(database.items.size, 0, 'Browsing should not allocate DynamoDB writes');

  const body = { items: [{ id: 8, qty: 1 }], paymentMode: 'cash' };
  await data('/api/orders', { body }, 409);
  await data('/api/orders', { cookie: visitorA, requestOrigin: 'https://example.invalid', body }, 403);
  assert.equal((await send('/API/admin/export/', { cookie: visitorA })).statusCode, 403);
  const competing = await Promise.all([send('/api/orders', { cookie: visitorA, body }), send('/api/orders', { cookie: visitorA, body })]);
  assert.deepEqual(competing.map(result => result.statusCode).sort(), [201, 409]);
  const order = JSON.parse(competing.find(result => result.statusCode === 201).body);
  assert.equal(order.total, 165.20);
  assert.equal((await data('/api/reports/shift-close', { cookie: visitorA })).channels.cash.expected, 1372.28);
  assert.equal((await data('/api/reports/shift-close', { cookie: visitorB })).channels.cash.expected, 1207.08);
  assert.equal((await send('/orders/' + order.id + '/invoice', { cookie: visitorB })).statusCode, 404);
  await data('/api/customers/' + staff.customers[0].id + '/settle', { cookie: visitorA, body: { amount: '1.01', mode: 'upi' } }, 201);
  await data('/api/orders/' + order.id + '/cancel', { cookie: visitorA, body: {} });
  const updated = await data('/api/reports/shift-close', { cookie: visitorA });
  assert.equal(updated.channels.cash.expected, 1207.08);
  assert.equal(updated.channels.upi.expected, 693.16);

  const reset = await send('/api/demo/reset', { cookie: visitorA, body: {} });
  const clean = cookieFrom(reset);
  assert.notEqual(clean, visitorA);
  assert.equal((await data('/api/reports/shift-close', { cookie: clean })).channels.upi.expected, 692.15);
  now += 7_201_000;
  const expired = await send('/api/orders', { cookie: visitorA, body });
  assert.equal(expired.statusCode, 409);
  assert.notEqual(cookieFrom(expired), visitorA);
});
