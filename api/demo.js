const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { createVercelDemo } = require('../cloud/vercel-demo');

module.exports = createVercelDemo(readFileSync(join(__dirname, '../cloud/.vercel-demo-key')));
