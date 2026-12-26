const { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } = require('node:fs');
const { join, resolve } = require('node:path');
const { sanitizeFixture } = require('../cloud/demo-fixture');
const { tax, inventory, coupons } = require('../config');

const root = resolve(__dirname, '..');
const dist = join(root, 'dist');
mkdirSync(dist, { recursive: true });
const stage = mkdtempSync(join(dist, 'vercel-demo-'));
const files = [
  'api/demo.js', 'cloud/demo-fixture.js', 'cloud/handler.js', 'cloud/vercel-demo.js',
  'lib', 'routes', 'public', 'server.js', 'package-lock.json', 'vercel.json',
  'scripts/demo-scenario.js', 'scripts/build-vercel-demo.js'
];
for (const name of files) {
  mkdirSync(resolve(stage, name, '..'), { recursive: true });
  cpSync(join(root, name), join(stage, name), { recursive: true });
}
const manifest = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
manifest.engines.node = '24.x';
manifest.scripts.postinstall = 'node scripts/build-vercel-demo.js';
writeFileSync(join(stage, 'package.json'), JSON.stringify(manifest, null, 2) + '\n');
const config = { port: 3000, host: '127.0.0.1', adminKey: '', tax, inventory, coupons };
writeFileSync(join(stage, 'config.js'), 'module.exports = ' + JSON.stringify(config, null, 2) + ';\n');
mkdirSync(join(stage, 'data'), { recursive: true });
writeFileSync(join(stage, 'data/db.json'), JSON.stringify(sanitizeFixture()));
console.log(stage);
