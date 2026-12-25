const shiftCloseView = (() => {
  const element = id => document.getElementById(id);
  const form = element('close-form');
  const date = element('close-date');
  const latest = element('close-latest');
  const status = element('close-status');
  const results = element('close-results');
  const rows = Object.fromEntries(['cash', 'upi', 'other'].map(mode => [mode, element('close-' + mode)]));
  let report;
  let request = 0;

  function money(value) {
    return fmtMoney(value);
  }

  function compare(mode) {
    const input = rows[mode].querySelector('input');
    const output = rows[mode].querySelector('output');
    output.removeAttribute('data-state');
    if (!input.validity.valid || (input.value && !Number.isSafeInteger(Math.round(Number(input.value) * 100)))) {
      output.textContent = 'Enter a valid amount';
    } else if (input.value === '') {
      output.textContent = 'Awaiting count';
    } else {
      const difference = Math.round(Number(input.value) * 100) - Math.round(report.channels[mode].expected * 100);
      output.dataset.state = difference === 0 ? 'matched' : 'difference';
      output.textContent = difference === 0
        ? 'Matched'
        : money(Math.abs(difference) / 100) + (difference > 0 ? ' over' : ' short');
    }
  }

  function invoiceLink(id) {
    const link = document.createElement('a');
    link.href = '/orders/' + encodeURIComponent(id) + '/invoice';
    link.target = '_blank';
    link.rel = 'noopener';
    link.textContent = 'Invoice #' + id;
    return link;
  }

  function render(data) {
    if (!report || report.day !== data.day) {
      rows.cash.querySelector('input').value = '';
      rows.upi.querySelector('input').value = '';
    }
    report = data;
    date.value = data.day;
    latest.disabled = !data.latestActivity || data.latestActivity === data.day;
    element('close-credit').textContent = money(data.creditIssued);
    element('close-collected').textContent = money(data.creditCollected);
    element('close-tax').textContent = money(data.taxBilled);
    element('close-orders').textContent = data.activeOrders;
    element('close-pending').textContent = data.pending + ' pending dispatch';
    for (const [mode, values] of Object.entries(data.channels)) {
      const cells = rows[mode].querySelectorAll('td');
      cells[0].textContent = money(values.fromOrders);
      cells[1].textContent = money(values.fromSettlements);
      cells[2].textContent = money(values.expected);
    }
    compare('cash');
    compare('upi');

    const exceptions = element('close-exceptions');
    exceptions.replaceChildren();
    for (const exception of data.exceptions) {
      const item = document.createElement('li');
      item.append(invoiceLink(exception.orderId));
      if (exception.kind === 'cancellation') {
        item.append('Cancelled · ' + money(exception.amount) + (exception.mode === 'khata'
          ? ' Khata debit reversed.' : ' · check whether a refund is due.'));
      } else {
        item.append('Invoice vs ledger · total ' + money(exception.totalDelta) +
          ', GST ' + money(exception.taxDelta) + ', discount ' + money(exception.discountDelta) + '.');
      }
      exceptions.append(item);
    }
    if (!exceptions.children.length) {
      const item = document.createElement('li');
      item.textContent = 'No invoice or cancellation exceptions.';
      exceptions.append(item);
    }

    const activity = element('close-activity');
    activity.replaceChildren();
    for (const entry of data.activity) {
      const row = activity.insertRow();
      const reference = row.insertCell();
      reference.append(entry.kind === 'order' ? invoiceLink(entry.id) : 'Payment #' + entry.id);
      row.insertCell().textContent = entry.kind === 'settlement' ? 'Khata repayment' : entry.pending ? 'Pending order' : 'Order';
      row.insertCell().textContent = entry.mode.toUpperCase();
      const amount = row.insertCell();
      amount.className = 'close-amount';
      amount.textContent = money(entry.amount);
    }
    if (!activity.rows.length) {
      const empty = activity.insertRow().insertCell();
      empty.colSpan = 4;
      empty.textContent = 'No active orders or Khata payments on this date.';
    }
    status.textContent = '';
    results.hidden = false;
  }

  async function load(selectedDay = date.value) {
    const requestId = ++request;
    status.textContent = 'Loading shift…';
    results.hidden = true;
    latest.disabled = true;
    try {
      const query = selectedDay ? '?date=' + encodeURIComponent(selectedDay) : '';
      const response = await fetch('/api/reports/shift-close' + query);
      const data = await response.json();
      if (requestId !== request) return;
      if (!response.ok) throw new Error(data.error || 'Could not load shift');
      render(data);
    } catch (error) {
      if (requestId !== request) return;
      status.textContent = error.message;
      latest.disabled = !report?.latestActivity;
    }
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    load();
  });
  date.addEventListener('input', () => {
    request++;
    latest.disabled = !report?.latestActivity || report.latestActivity === date.value;
    results.hidden = true;
    status.textContent = 'Select View shift to load this date.';
  });
  latest.addEventListener('click', () => load(report.latestActivity));
  for (const mode of ['cash', 'upi']) {
    rows[mode].querySelector('input').addEventListener('input', () => compare(mode));
  }
  return { load };
})();
