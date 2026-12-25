var express = require('express');
var bodyParser = require('body-parser');
var path = require('path');

var config = require('./config');
var store = require('./lib/store');
var orders = require('./lib/orders');
var invoice = require('./lib/invoice');

var productRoutes = require('./routes/products');
var orderRoutes = require('./routes/orders');
var customerRoutes = require('./routes/customers');
var reportRoutes = require('./routes/reports');

var app = express();
app.disable('x-powered-by');
app.use(bodyParser.json());
app.use('/api', function (req, res, next) {
  res.set('Cache-Control', 'no-store');
  next();
});
app.use(express.static(path.join(__dirname, 'public')));

app.use('/api', productRoutes);
app.use('/api', orderRoutes);
app.use('/api', customerRoutes);
app.use('/api', reportRoutes);

// Added Nov 2021 (Neha): Printable HTML invoice view for the accountant
app.get('/orders/:id/invoice', function (req, res) {
  res.set('Cache-Control', 'no-store');
  var db = store.read();
  var o = orders.get(db, req.params.id);
  if (!o) return res.status(404).send('Order not found');
  res.send(invoice.render(o, store.requestShop()));
});

app.use(function (err, req, res, next) {
  if (res.headersSent) return next(err);
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Request body must be valid JSON' });
  if (err.status === 413) return res.status(413).json({ error: 'Request body is too large' });
  if (err.status === 415) return res.status(415).json({ error: 'Unsupported request encoding' });
  console.error('ShopLedger request failed', req.method, req.path, err.code || err.name);
  res.status(500).json({ error: 'ShopLedger could not complete the request' });
});

if (require.main === module) {
  app.listen(config.port, config.host, function () {
    console.log('ShopLedger listening on http://' + config.host + ':' + config.port);
  });
}

module.exports = app;
