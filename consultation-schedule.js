// Shared request rules for the browser and /api/contact. No booking is created.
(function (root, factory) {
  const rules = factory();
  if (typeof module === 'object' && module.exports) module.exports = rules;
  else root.AUConsultation = rules;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const timeZone = 'Europe/London';
  const duration = 30;
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  });
  const categories = Object.freeze({
    general: 'General enquiry',
    'hospitality-finance': 'Hospitality financial management',
    'travel-industry-accounting': 'Travel Industry Accounting',
    'business-performance': 'Business performance, budgeting & forecasting',
    'business-planning': 'Business planning & advisory',
    compliance: 'HMRC & Companies House compliance',
    'dormant-company': 'Dormant company accounts & compliance',
    accounting: 'Bookkeeping, payroll, VAT or accounting',
    consultation: 'Free 30-minute consultation request'
  });
  function londonNow(now = new Date()) {
    const parts = Object.fromEntries(formatter.formatToParts(now).map(p => [p.type, p.value]));
    return { date: parts.year + '-' + parts.month + '-' + parts.day,
      minutes: Number(parts.hour) * 60 + Number(parts.minute) };
  }
  function weekday(date) {
    if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
    const parsed = new Date(date + 'T12:00:00Z');
    if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) return null;
    return parsed.getUTCDay();
  }
  function clock(minutes) {
    return String(Math.floor(minutes / 60)).padStart(2, '0') + ':' + String(minutes % 60).padStart(2, '0');
  }
  function dateError(date, now = new Date()) {
    const day = weekday(date);
    if (day === null) return 'Please select a valid date.';
    if (date < londonNow(now).date) return 'Please select today or a future date (London time).';
    if (day === 0) return 'Consultations are available Monday to Saturday. Please choose another date.';
    return '';
  }
  function slots(date, now = new Date()) {
    if (dateError(date, now)) return [];
    const today = londonNow(now);
    const saturday = weekday(date) === 6;
    const start = saturday ? 10 * 60 : 9 * 60;
    const end = saturday ? 14 * 60 : 18 * 60;
    const result = [];
    for (let t = start; t + duration <= end; t += duration) {
      if (date === today.date && t <= today.minutes) continue;
      result.push({ value: clock(t), label: clock(t) + '–' + clock(t + duration) });
    }
    return result;
  }
  function appointmentError(date, time, now = new Date()) {
    return dateError(date, now) ||
      (slots(date, now).some(slot => slot.value === time)
        ? '' : 'Please select a future 30-minute start time within our consultation hours (London time).');
  }
  return Object.freeze({ timeZone, duration, categories, londonNow, dateError, slots, appointmentError });
});
