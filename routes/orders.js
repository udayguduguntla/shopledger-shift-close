var express = require('express');
var store = require('../lib/store');
var inventory = require('../lib/inventory');
var pricing = require('../lib/pricing');
var coupons = require('../lib/coupons');
var orders = require('../lib/orders');
var ledger = require('../lib/ledger');
var cart = require('../lib/cart');
var dates = require('../lib/dates');

var router = express.Router();

router.get('/orders', function (req, res) {
  var db = store.read();
  var filters = {
    status: req.query.status || 'all',
    search: req.query.search || '',
    from: req.query.from || '',
    to: req.query.to || ''
  };
  var fromKey = dates.normalizeDateKey(filters.from);
  var toKey = dates.normalizeDateKey(filters.to);
  if ((filters.from && !fromKey) || (filters.to && !toKey) || (fromKey && toKey && fromKey > toKey)) {
    return res.status(400).json({ error: 'Select a valid order date range' });
  }
  res.json(orders.list(db, filters));
});

router.get('/orders/:id', function (req, res) {
  var db = store.read();
  var o = orders.get(db, req.params.id);
  if (!o) return res.status(404).json({ error: 'Order not found' });
  res.json(o);
});

router.post('/orders', function (req, res) {
  var db = store.read();
  var body = req.body || {};
  var resolved = cart.resolveItems(db.products, body.items ?? []);
  if (resolved.error) return res.status(400).json({ error: resolved.error });
  var items = resolved.items;
  if (!items.length) {
    return res.status(400).json({ error: 'Pick at least one item to place an order' });
  }

  if ((body.customer != null && (typeof body.customer !== 'string' || body.customer.length > 120)) ||
      (body.coupon != null && (typeof body.coupon !== 'string' || body.coupon.length > 40))) {
    return res.status(400).json({ error: 'Check the customer name and coupon' });
  }
  var paymentMode = typeof body.paymentMode === 'string' ? body.paymentMode.toLowerCase() : body.paymentMode ?? 'cash';
  var status = body.status ?? 'completed';
  if (!['cash', 'upi', 'khata'].includes(paymentMode) || !['completed', 'pending'].includes(status)) {
    return res.status(400).json({ error: 'Select a supported payment mode and fulfillment status' });
  }

  var stock = inventory.check(db.products, items);
  if (!stock.ok) {
    return res.status(409).json({ error: stock.msg });
  }

  var sub = pricing.subtotal(items);
  var rawCoupon = coupons.normalizeCode(body.coupon);
  if (rawCoupon) {
    var checkCoupon = coupons.validate(rawCoupon, sub);
    if (!checkCoupon.valid) {
      return res.status(400).json({ error: checkCoupon.error });
    }
  }

  var totals = pricing.computeTotals(items, rawCoupon);
  var customerName = (body.customer || '').trim() || 'Walk-in';
  var customerId = null;
  if (body.customerId != null && body.customerId !== '') {
    var rawId = body.customerId;
    customerId = typeof rawId === 'string' && /^\d+$/.test(rawId) ? Number(rawId) : rawId;
    var custObj = Number.isSafeInteger(customerId) && ledger.findCustomer(db, customerId);
    if (!custObj) return res.status(400).json({ error: 'Customer account not found' });
    customerName = custObj.name;
  }

  if (paymentMode === 'khata') {
    if (!customerId) {
      return res.status(400).json({ error: 'Select a registered Khata customer account for credit billing' });
    }
    var khataRes = ledger.chargeOrderToKhata(db, customerId, totals.total);
    if (!khataRes.ok) {
      return res.status(409).json({ error: khataRes.error });
    }
  }

  inventory.reserve(db.products, items);

  var order = orders.add(db, {
    customer: customerName,
    customerId: customerId,
    paymentMode: paymentMode,
    status: status,
    items: items,
    coupon: rawCoupon,
    subtotal: totals.subtotal,
    discount: totals.discount,
    tax: totals.tax,
    total: totals.total,
    invoicePricing: totals
  });

  store.appendAudit(db, 'ORDER_CREATED', 'Order #' + order.id + ' (' + customerName + ') ₹' + order.total.toFixed(2));
  store.write(db);

  res.status(201).json(order);
});

router.post('/orders/:id/cancel', function (req, res) {
  var db = store.read();
  var reason = (req.body && req.body.reason) ? req.body.reason : 'Cancelled from order desk';
  if (typeof reason !== 'string' || reason.length > 200) {
    return res.status(400).json({ error: 'Cancellation reason must be 200 characters or fewer' });
  }
  var result = orders.cancel(db, req.params.id, reason);

  if (!result.ok) {
    return res.status(400).json({ error: result.error });
  }

  store.appendAudit(db, 'ORDER_CANCELLED', 'Order #' + result.order.id + ' cancelled');
  store.write(db);

  res.json(result.order);
});

module.exports = router;
