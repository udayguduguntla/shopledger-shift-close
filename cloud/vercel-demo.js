const { AsyncLocalStorage } = require('node:async_hooks');
const { createHmac, timingSafeEqual } = require('node:crypto');
const { gzipSync, gunzipSync } = require('node:zlib');
const { createHandler } = require('./handler');

const names = ['__Host-shopledger-state-0', '__Host-shopledger-state-1', '__Host-shopledger-state-2'];
const chunkSize = 3000;
const cookieFlags = '; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=';

exports.createVercelDemo = function (key) {
  const scope = new AsyncLocalStorage();
  function signature(value) {
    return createHmac('sha256', key).update(value).digest('base64url');
  }
  const handle = createHandler({
    async read(id) {
      const { cookies } = scope.getStore();
      const token = names.map(name => cookies.get(name) || '').join('');
      if (!token || token.length > names.length * chunkSize) return undefined;
      const [payload, mac, extra] = token.split('.');
      if (extra !== undefined || !/^[\w-]{43}$/.test(mac || '')) return undefined;
      if (!timingSafeEqual(Buffer.from(mac), Buffer.from(signature(id + '.' + payload)))) return undefined;
      return JSON.parse(gunzipSync(Buffer.from(payload, 'base64url'), { maxOutputLength: 256 * 1024 }));
    },
    async save(id, session) {
      const json = JSON.stringify(session);
      if (Buffer.byteLength(json) > 256 * 1024) return 'limit';
      const payload = gzipSync(json).toString('base64url');
      const token = payload + '.' + signature(id + '.' + payload);
      if (token.length > names.length * chunkSize) return 'limit';
      const { outgoing } = scope.getStore();
      names.forEach((name, index) => {
        const value = token.slice(index * chunkSize, (index + 1) * chunkSize);
        const age = value ? Math.max(1, session.expiresAt - Math.floor(Date.now() / 1000)) : 0;
        outgoing.push(name + '=' + value + cookieFlags + age);
      });
      return 'saved';
    }
  });

  return async function (req, res) {
    const url = new URL(req.url, 'https://localhost');
    const rewritten = ['/api/demo', '/api/demo.js'].includes(url.pathname) &&
      url.searchParams.get('__shopledger_path');
    if (rewritten) url.searchParams.delete('__shopledger_path');
    const rawPath = rewritten || url.pathname;
    const host = req.headers.host;
    const cookiePairs = (req.headers.cookie || '').split(/;\s*/).filter(Boolean);
    const cookies = new Map(cookiePairs.map(pair => [pair.slice(0, pair.indexOf('=')), pair.slice(pair.indexOf('=') + 1)]));
    const outgoing = [];
    const chunks = [];
    let size = 0;
    if (req.method === 'POST') {
      for await (const chunk of req) {
        size += chunk.length;
        if (size > 100 * 1024) {
          res.statusCode = 413;
          return res.end('Request body is too large');
        }
        chunks.push(chunk);
      }
    }
    const result = await scope.run({ cookies, outgoing }, () => handle({
      version: '2.0',
      rawPath,
      rawQueryString: url.searchParams.toString(),
      headers: req.headers,
      cookies: cookiePairs,
      requestContext: { domainName: host, http: { method: req.method, path: rawPath } },
      body: chunks.length ? Buffer.concat(chunks).toString('utf8') : undefined
    }, {}));
    if (req.method === 'POST' && rawPath === '/api/demo/reset' && result.statusCode === 200) {
      for (const name of names) outgoing.push(name + '=' + cookieFlags + '0');
    }
    res.statusCode = result.statusCode;
    for (const [name, value] of Object.entries(result.headers || {})) res.setHeader(name, value);
    const responseCookies = [...(result.cookies || []), ...outgoing];
    if (responseCookies.length) res.setHeader('Set-Cookie', responseCookies);
    res.end(result.isBase64Encoded ? Buffer.from(result.body, 'base64') : result.body);
  };
};
