const { randomUUID } = require('node:crypto');
const serverlessExpress = require('@codegenie/serverless-express');
const app = require('../server');
const dates = require('../lib/dates');
const store = require('../lib/store');
const { buildDemoFixture } = require('./demo-fixture');

const cookieName = '__Host-shopledger-demo';
const lifetimeSeconds = 2 * 60 * 60;
const maxChanges = 40;
const demoShop = {
  name: 'ShopLedger Demo Store',
  tagline: 'Sample wholesale and retail counter',
  address: 'Fictional demo shop, Pune',
  phone: 'Sample contact',
  gstin: 'DEMO',
  stateCode: '27 (Maharashtra)'
};

function response(statusCode, payload) {
  return {
    statusCode,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
    body: JSON.stringify(payload)
  };
}

function withCookie(result, id) {
  const cookie = cookieName + '=' + id + '; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=' + lifetimeSeconds;
  return { ...result, cookies: [...(result.cookies || []), cookie] };
}

function getSessionId(event) {
  const match = event.cookies?.find(cookie => cookie.startsWith(cookieName + '='));
  const id = match?.slice(cookieName.length + 1);
  return /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/.test(id || '') ? id : undefined;
}

exports.createHandler = function (sessions, { now = Date.now } = {}) {
  const proxy = serverlessExpress({ app });
  let seedDate;
  let seed;

  async function bootstrapRequest(path, body) {
    const method = body === undefined ? 'GET' : 'POST';
    const rawPath = '/api' + path;
    const domainName = 'demo.lambda-url.us-east-1.on.aws';
    const result = await proxy({
      version: '2.0', rawPath, rawQueryString: '',
      requestContext: { domainName, http: { method, path: rawPath } },
      headers: { host: domainName, 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body)
    }, {});
    if (result.statusCode >= 400) throw new Error('Could not build demo fixture: ' + path);
    return JSON.parse(result.body);
  }

  function seededShift() {
    const date = dates.today();
    if (date !== seedDate || !seed) {
      seedDate = date;
      seed = buildDemoFixture(bootstrapRequest).catch(error => {
        seed = undefined;
        throw error;
      });
    }
    return seed;
  }

  return async function handle(event, context) {
    const { rawPath, requestContext } = event;
    const method = requestContext?.http?.method;
    const route = rawPath.toLowerCase();
    if (rawPath === '/healthz' && method === 'GET') return response(200, { status: 'ok', mode: 'demo' });
    if (/^\/api\/admin\/export\/?$/.test(route)) return response(403, { error: 'Export is disabled in the public demo' });

    let id = getSessionId(event);
    if (method === 'POST') {
      if (event.headers?.origin !== 'https://' + requestContext.domainName) {
        return response(403, { error: 'Open ShopLedger to use the demo' });
      }
      if (rawPath === '/api/demo/reset') return withCookie(response(200, { reset: true }), randomUUID());
      if (!id) return response(409, { error: 'Open or reload the demo before making a change' });
    }

    try {
      const databaseRoute = route.startsWith('/api/') || /^\/orders\/[^/]+\/invoice\/?$/.test(route);
      if (!databaseRoute) {
        const result = await proxy(event, context);
        if (method !== 'GET' || !['/', '/index.html'].includes(rawPath) || result.statusCode !== 200) return result;
        const headers = Object.fromEntries(Object.entries(result.headers || {}).filter(([key]) =>
          !['content-length', 'etag', 'last-modified'].includes(key.toLowerCase())));
        headers['cache-control'] = 'no-store';
        const home = { ...result, headers, body: result.body.replace('<body>', '<body data-hosted-demo>') };
        return id ? home : withCookie(home, randomUUID());
      }

      const seconds = Math.floor(now() / 1000);
      let current = id ? await sessions.read(id) : undefined;
      let newCookie = !id;
      if (current && current.expiresAt <= seconds) {
        if (method === 'POST') {
          return withCookie(response(409, { error: 'Your demo expired. Reload the page to start a fresh shift.' }), randomUUID());
        }
        current = undefined;
        newCookie = true;
      }
      if (newCookie) id = randomUUID();

      if (method === 'POST' && (current?.version || 0) >= maxChanges) {
        return response(429, { error: 'Demo change limit reached. Reset the demo to continue.' });
      }
      const data = current?.data ?? structuredClone(await seededShift());
      const scope = { data, shop: demoShop, changed: false };
      const result = await store.withRequestStore(scope, () => proxy(event, context));
      if (scope.changed && result.statusCode < 400) {
        const outcome = await sessions.save(id, {
          data: scope.data,
          version: (current?.version || 0) + 1,
          expiresAt: current?.expiresAt || seconds + lifetimeSeconds
        }, current?.version, seconds);
        if (outcome === 'conflict') return response(409, { error: 'Your demo changed in another tab. Reload before retrying.' });
        if (outcome === 'limit') return response(429, { error: 'Demo storage limit reached. Reset the demo to continue.' });
      }
      return newCookie ? withCookie(result, id) : result;
    } catch (error) {
      console.error('ShopLedger demo request failed', error.name);
      return response(503, { error: 'Demo temporarily unavailable. Try again in a moment.' });
    }
  };
};
