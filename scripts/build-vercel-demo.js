const { randomBytes } = require('node:crypto');
const { writeFileSync } = require('node:fs');
const { join } = require('node:path');

writeFileSync(join(__dirname, '../cloud/.vercel-demo-key'), randomBytes(32), { mode: 0o600 });
