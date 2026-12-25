var tradingDate = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit'
});

exports.today = function () {
  return tradingDate.format(new Date());
};

// Accepts the stored and date-picker formats and returns a sortable date.
exports.normalizeDateKey = function (value) {
  if (typeof value !== 'string') return '';
  var text = value.trim();
  var stored = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text);
  var key = stored ? stored[3] + '-' + stored[2] + '-' + stored[1] : text;
  if (!/^[1-9]\d{3}-\d{2}-\d{2}$/.test(key)) return '';
  var timestamp = new Date(key + 'T00:00:00Z');
  if (!Number.isFinite(timestamp.getTime()) || timestamp.toISOString().slice(0, 10) !== key) return '';
  return key;
};

exports.getFiscalYear = function (dateStr) {
  var key = exports.normalizeDateKey(dateStr);
  if (!key) return 'FY21-22';
  var month = Number(key.slice(5, 7));
  var year = Number(key.slice(0, 4));
  if (month >= 4) {
    return 'FY' + String(year).slice(-2) + '-' + String(year + 1).slice(-2);
  }
  return 'FY' + String(year - 1).slice(-2) + '-' + String(year).slice(-2);
};
