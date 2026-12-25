var fs = require('fs');
var path = require('path');
var { AsyncLocalStorage } = require('node:async_hooks');

var SEED_FILE = path.join(__dirname, '..', 'data', 'db.json');
var DB_FILE = path.resolve(process.env.SHOPLEDGER_DB || path.join(__dirname, '..', '.shopledger', 'db.json'));
var requestStore = new AsyncLocalStorage();

exports.withRequestStore = function (scope, run) {
  return requestStore.run(scope, run);
};

exports.requestShop = function () {
  return requestStore.getStore()?.shop;
};

function ensureStructure(db) {
  if (!db.products) db.products = [];
  if (!db.orders) db.orders = [];
  if (!db.customers) db.customers = [];
  if (!db.settlements) db.settlements = [];
  if (!db.auditLog) db.auditLog = [];
  if (!db.nextOrderId) db.nextOrderId = 1001;
  if (!db.nextSettlementId) db.nextSettlementId = 501;
  return db;
}

exports.read = function () {
  var scoped = requestStore.getStore();
  if (scoped) return ensureStructure(scoped.data);
  if (!fs.existsSync(DB_FILE)) {
    fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
    try {
      fs.copyFileSync(SEED_FILE, DB_FILE, fs.constants.COPYFILE_EXCL);
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
    }
  }
  var raw = fs.readFileSync(DB_FILE, 'utf8');
  var parsed = JSON.parse(raw);
  return ensureStructure(parsed);
};

exports.write = function (db) {
  ensureStructure(db);
  var scoped = requestStore.getStore();
  if (scoped) {
    scoped.data = db;
    scoped.changed = true;
    return;
  }
  var staging = DB_FILE + '.' + process.pid + '.tmp';
  try {
    fs.writeFileSync(staging, JSON.stringify(db, null, 2), { mode: 0o600 });
    fs.renameSync(staging, DB_FILE);
  } finally {
    fs.rmSync(staging, { force: true });
  }
};

exports.appendAudit = function (db, action, details) {
  if (!db.auditLog) db.auditLog = [];
  db.auditLog.unshift({
    ts: new Date().toISOString(),
    action: action,
    details: details || ''
  });
  if (db.auditLog.length > 100) {
    db.auditLog = db.auditLog.slice(0, 100);
  }
};
