const dates = require('./dates');
const { reconcileInvoice } = require('./reports');

function paise(amount) {
  return Math.round(Number(amount) * 100);
}

exports.summarize = function (db, requestedDay) {
  const today = dates.normalizeDateKey(dates.today());
  const day = dates.normalizeDateKey(requestedDay ?? today);
  if (!day) return { error: 'Choose a valid trading date' };

  const channels = {
    cash: { fromOrders: 0, fromSettlements: 0 },
    upi: { fromOrders: 0, fromSettlements: 0 },
    other: { fromOrders: 0, fromSettlements: 0 }
  };
  const activity = [];
  const exceptions = [];
  let latestActivity = '';
  let pending = 0;
  let activeOrders = 0;
  let creditIssued = 0;
  let creditCollected = 0;
  let taxBilled = 0;

  for (const order of db.orders || []) {
    const orderDay = dates.normalizeDateKey(order.date);
    const mode = String(order.paymentMode || 'cash').toLowerCase();
    const cancelledOn = order.status === 'cancelled'
      ? dates.normalizeDateKey(order.cancelledAt) || orderDay
      : '';
    if (orderDay > latestActivity) latestActivity = orderDay;
    if (cancelledOn > latestActivity) latestActivity = cancelledOn;

    if (cancelledOn === day) {
      exceptions.push({ kind: 'cancellation', orderId: order.id, mode, amount: order.total });
    }
    if (orderDay !== day || (cancelledOn && cancelledOn <= day)) continue;

    activeOrders++;
    const pendingDispatch = (cancelledOn ? order.previousStatus : order.status) === 'pending';
    if (pendingDispatch) pending++;
    const amount = paise(order.total);
    taxBilled += paise(order.tax || 0);
    if (mode === 'khata') creditIssued += amount;
    else (Object.hasOwn(channels, mode) ? channels[mode] : channels.other).fromOrders += amount;

    activity.push({ kind: 'order', id: order.id, mode, amount: order.total, pending: pendingDispatch });
    const audit = reconcileInvoice(order);
    if (!audit.matched) {
      exceptions.push({ kind: 'invoice', orderId: order.id, totalDelta: audit.delta, taxDelta: audit.taxDelta, discountDelta: audit.discountDelta });
    }
  }

  for (const settlement of db.settlements || []) {
    const settlementDay = dates.normalizeDateKey(settlement.date);
    if (settlementDay > latestActivity) latestActivity = settlementDay;
    if (settlementDay !== day) continue;
    const mode = String(settlement.mode || 'other').toLowerCase();
    const amount = paise(settlement.amount);
    creditCollected += amount;
    (Object.hasOwn(channels, mode) ? channels[mode] : channels.other).fromSettlements += amount;
    activity.push({ kind: 'settlement', id: settlement.id, mode, amount: settlement.amount });
  }

  return {
    day, today, latestActivity, activeOrders, pending,
    creditIssued: creditIssued / 100, creditCollected: creditCollected / 100, taxBilled: taxBilled / 100,
    channels: Object.fromEntries(Object.entries(channels).map(([mode, totals]) => [mode, {
      fromOrders: totals.fromOrders / 100,
      fromSettlements: totals.fromSettlements / 100,
      expected: (totals.fromOrders + totals.fromSettlements) / 100
    }])),
    activity, exceptions
  };
};
