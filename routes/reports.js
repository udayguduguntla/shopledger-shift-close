var express = require('express');
var config = require('../config');
var store = require('../lib/store');
var reports = require('../lib/reports');
var pricing = require('../lib/pricing');
var coupons = require('../lib/coupons');
var cart = require('../lib/cart');
var shiftClose = require('../lib/shift-close');

var router = express.Router();

router.get('/reports/dashboard', function (req, res) {
  var db = store.read();
  res.json({
    shop: store.requestShop() || config.shop,
    summary: reports.getDashboardSummary(db),
    recentAudit: (db.auditLog || []).slice(0, 12)
  });
});

router.get('/reports/gst-reconciliation', function (req, res) {
  var db = store.read();
  res.json(reports.getGstReconciliation(db));
});

router.get('/reports/shift-close', function (req, res) {
  var result = shiftClose.summarize(store.read(), req.query.date);
  if (result.error) return res.status(400).json(result);
  res.json(result);
});

// Cart live preview calculation for the POS drawer
router.post('/pricing/preview', function (req, res) {
  var db = store.read();
  var body = req.body || {};
  var resolved = cart.resolveItems(db.products, body.items ?? []);
  if (resolved.error) return res.status(400).json({ error: resolved.error });
  if (body.coupon != null && (typeof body.coupon !== 'string' || body.coupon.length > 40)) {
    return res.status(400).json({ error: 'Check the coupon code' });
  }
  var sub = pricing.subtotal(resolved.items);
  var code = coupons.normalizeCode(body.coupon);
  var couponStatus = coupons.validate(code, sub);
  var totals = pricing.computeTotals(resolved.items, couponStatus.valid ? code : '');

  res.json({
    totals: totals,
    couponStatus: couponStatus
  });
});

router.get('/admin/export', function (req, res) {
  if (store.requestShop() || !config.adminKey || req.get('Authorization') !== 'Bearer ' + config.adminKey) return res.sendStatus(403);
  res.json(store.read());
});

module.exports = router;
