const inventory = require('./inventory');

exports.resolveItems = function (products, rawItems) {
  if (!Array.isArray(rawItems)) return { error: 'Items must be an array' };
  const items = [];
  for (const entry of rawItems) {
    const id = typeof entry?.id === 'string' && /^\d+$/.test(entry.id) ? Number(entry.id) : entry?.id;
    const quantity = typeof entry?.qty === 'string' && /^\d+$/.test(entry.qty) ? Number(entry.qty) : entry?.qty;
    if (!Number.isSafeInteger(id) || id < 1 || !Number.isSafeInteger(quantity) || quantity < 1) {
      return { error: 'Each item needs a valid product ID and a positive whole quantity' };
    }
    const product = inventory.find(products, id);
    if (!product) return { error: 'Unknown product ID ' + id };
    items.push({
      id: product.id, sku: product.sku, name: product.name,
      hsn: product.hsn, gstRate: product.gstRate, price: product.price, qty: quantity
    });
  }
  return { items };
};
