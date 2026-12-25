exports.populate = async function (request) {
  const { customers } = await request('/customers');
  const customerId = customers[0].id;
  const line = id => ({ id, qty: 1 });
  await request('/orders', { items: [line(1), line(6), line(8)], coupon: 'SAVE10' });
  await request('/orders', { items: [line(1)], paymentMode: 'upi' });
  await request('/orders', { items: [line(8)], paymentMode: 'khata', customerId, status: 'pending' });
  await request('/customers/' + customerId + '/settle', { amount: '20.15', mode: 'upi' });
  const voided = await request('/orders', { items: [line(8)] });
  await request('/orders/' + voided.id + '/cancel', {});
};
