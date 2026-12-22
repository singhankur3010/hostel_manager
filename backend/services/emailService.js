const nodemailer = require('nodemailer');
const mailConfig = require('../config/mailConfig');
const billGeneratedEmail = require('../emails/billGeneratedEmail');
const reminderEmail = require('../emails/reminderEmail');
const receiptEmail = require('../emails/receiptEmail');

let transporter = null;
let warnedMissingConfig = false;

// Built lazily so a missing/incomplete .env never crashes app startup - it
// only affects the one feature (email) that depends on it, and only when an
// email actually needs to go out.
function getTransporter() {
  if (transporter) return transporter;

  if (!mailConfig.SMTP_HOST || !mailConfig.SMTP_USER || !mailConfig.SMTP_PASS) {
    if (!warnedMissingConfig) {
      console.warn(
        '[email] SMTP is not configured (SMTP_HOST/SMTP_USER/SMTP_PASS) - billing emails will be skipped. ' +
          'Bill generation, payments and reminders still work normally.'
      );
      warnedMissingConfig = true;
    }
    return null;
  }

  transporter = nodemailer.createTransport({
    host: mailConfig.SMTP_HOST,
    port: mailConfig.SMTP_PORT,
    secure: mailConfig.SMTP_SECURE,
    auth: { user: mailConfig.SMTP_USER, pass: mailConfig.SMTP_PASS }
  });

  return transporter;
}

async function dispatch(to, { subject, html }) {
  const client = getTransporter();
  if (!client) return { sent: false, reason: 'smtp_not_configured' };
  if (!to) return { sent: false, reason: 'no_recipient_email' };

  try {
    await client.sendMail({
      from: `"${mailConfig.MAIL_FROM_NAME}" <${mailConfig.MAIL_FROM_ADDRESS}>`,
      to,
      subject,
      html
    });
    return { sent: true };
  } catch (err) {
    console.error(`[email] Failed to send "${subject}" to ${to}:`, err.message);
    return { sent: false, reason: 'send_failed', error: err.message };
  }
}

// Shapes a Bill + Tenant + Room trio into the flat data object every template expects.
function toTemplateData(bill, tenant, room) {
  return {
    tenantName: tenant.name,
    roomNumber: room.room_number,
    monthYear: bill.month_year,
    previousReading: bill.previous_reading,
    currentReading: bill.current_reading,
    unitsConsumed: bill.units_consumed,
    ratePerUnit: bill.rate_per_unit,
    electricityAmount: bill.amount,
    rentAmount: bill.rent_amount,
    totalAmount: bill.total_amount,
    dueDate: bill.due_date,
    paidAt: bill.paid_at ? new Date(bill.paid_at).toLocaleString('en-IN') : null
  };
}

async function sendBillGeneratedEmail(bill, tenant, room) {
  const data = toTemplateData(bill, tenant, room);
  return dispatch(tenant.email, billGeneratedEmail(data));
}

async function sendReminderEmail(bill, tenant, room, reminderNumber) {
  const data = toTemplateData(bill, tenant, room);
  return dispatch(tenant.email, reminderEmail(data, reminderNumber, mailConfig.REMINDER_MAX_COUNT));
}

async function sendPaymentReceiptEmail(bill, tenant, room) {
  const data = toTemplateData(bill, tenant, room);
  return dispatch(tenant.email, receiptEmail(data));
}

module.exports = { sendBillGeneratedEmail, sendReminderEmail, sendPaymentReceiptEmail };
