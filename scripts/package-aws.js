const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const { cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } = require('node:fs');
const { basename, dirname, join, resolve } = require('node:path');
const { sanitizeFixture } = require('../cloud/demo-fixture');

const root = resolve(__dirname, '..');
const dist = join(root, 'dist');
const archiveName = 'ShopLedger-aws-demo.zip';
const archive = join(dist, archiveName);
if (!process.env.npm_execpath) throw new Error('Run npm run package:aws');
mkdirSync(dist, { recursive: true });
const stage = mkdtempSync(join(dist, '.lambda-stage-'));

try {
  for (const path of ['package.json', 'package-lock.json', 'config.js', 'server.js', 'lib', 'routes', 'public', 'cloud']) {
    cpSync(join(root, path), join(stage, path), { recursive: true });
  }
  mkdirSync(join(stage, 'scripts'));
  cpSync(join(root, 'scripts', 'demo-scenario.js'), join(stage, 'scripts', 'demo-scenario.js'));
  mkdirSync(join(stage, 'data'));
  writeFileSync(join(stage, 'data', 'db.json'), JSON.stringify(sanitizeFixture()));

  const install = ['ci', '--omit=dev', '--no-audit', '--no-fund', '--cache', join(root, '.npm-cache')];
  if (process.argv.includes('--offline')) install.push('--offline');
  execFileSync(process.execPath, [process.env.npm_execpath, ...install], { cwd: stage, stdio: 'inherit' });

  if (process.platform === 'win32') {
    execFileSync('tar.exe', ['-a', '-cf', archive, '-C', stage, '.'], { stdio: 'inherit' });
  } else {
    execFileSync('zip', ['-qr', archive, '.'], { cwd: stage, stdio: 'inherit' });
  }
  const hash = createHash('sha256').update(readFileSync(archive)).digest('hex');
  writeFileSync(archive + '.sha256', hash + '  ' + archiveName + '\n');
  console.log(archive);
  console.log('SHA-256 ' + hash);
} finally {
  const resolved = realpathSync(stage);
  if (dirname(resolved) !== realpathSync(dist) || !basename(resolved).startsWith('.lambda-stage-')) {
    throw new Error('Unexpected Lambda staging directory');
  }
  rmSync(resolved, { recursive: true, force: true });
}
