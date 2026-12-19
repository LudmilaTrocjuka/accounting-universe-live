// /api/contact.js – Vercel Serverless Function (Node runtime)
// Sends enquiry requests via SMTP. It never books an appointment in Zoho.
// ENV: SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, TO_EMAIL, FROM_EMAIL
// Optional MIN_SUBMIT_SECONDS (default 2).
const nodemailer = require('nodemailer');
const rules = require('../consultation-schedule.js');

const clean = value => typeof value === 'string' ? value.trim() : '';
const escapeHtml = text => text.replace(/[&<>"']/g, ch =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
const headerText = text => text.replace(/[\r\n]+/g, ' ');

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  try {
    const body = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return res.status(400).json({ ok: false, error: 'Invalid request.' });
    }

    if (body.website) {
      return res.status(200).json({ ok: true, received: true }); // honeypot
    }

    const minSeconds = Number(process.env.MIN_SUBMIT_SECONDS || 2);
    const elapsed = Date.now() - Number(body.ts);
    if (!body.ts || !Number.isFinite(elapsed) || elapsed < Math.max(0, Number.isFinite(minSeconds) ? minSeconds : 2) * 1000) {
      return res.status(429).json({ ok: false, error: 'Too fast. Please try again.' });
    }

    const name = clean(body.name);
    const email = clean(body.email);
    const company = clean(body.company);
    const message = clean(body.message);
    // Legacy clients that do not send a category remain valid general enquiries.
    const type = body.enquiry_type === undefined ? 'general' : clean(body.enquiry_type);
    if (!name || !email || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ ok: false, error: 'Please enter your name, a valid email address and a message.' });
    }
    if (!Object.hasOwn(rules.categories, type)) {
      return res.status(400).json({ ok: false, error: 'Please choose a valid enquiry category.' });
    }

    const isConsult = type === 'consultation';
    const category = rules.categories[type];
    const date = clean(body.preferred_date), time = clean(body.preferred_time);
    if (isConsult) {
      const error = rules.appointmentError(date, time);
      if (error) return res.status(400).json({ ok: false, error });
    }

    const lines = [
      ['Name', name], ['Email', email], ['Company', company || '-'], ['Enquiry category', category]
    ];
    if (isConsult) {
      lines.push(['Preferred date', date], ['Preferred start time', time + ' Europe/London (GMT/BST)'],
        ['Duration', '30 minutes'], ['Status', 'Request only – not a confirmed booking']);
    }

    const transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 465),
      secure: Number(process.env.SMTP_PORT || 465) === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
    });

    await transport.sendMail({
      from: `"Website Contact" <${process.env.FROM_EMAIL || process.env.SMTP_USER}>`,
      to: process.env.TO_EMAIL,
      replyTo: email,
      subject: `${category}: ${headerText(name)}${company ? ' (' + headerText(company) + ')' : ''}`,
      text: lines.map(([label, value]) => label + ': ' + value).join('\n') + '\n\nMessage:\n' + message,
      html: lines.map(([label, value]) => '<p><strong>' + escapeHtml(label) + ':</strong> ' + escapeHtml(value) + '</p>').join('\n') +
        '<p><strong>Message:</strong><br>' + escapeHtml(message).replace(/\r?\n/g, '<br>') + '</p>'
    });

    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ ok: false, error: 'Failed to send email.' });
  }
};
