require('dotenv').config();

module.exports = {
  SMTP_HOST: process.env.SMTP_HOST || '',
  SMTP_PORT: Number(process.env.SMTP_PORT) || 587,
  SMTP_SECURE: process.env.SMTP_SECURE === 'true',
  SMTP_USER: process.env.SMTP_USER || '',
  SMTP_PASS: process.env.SMTP_PASS || '',

  MAIL_FROM_NAME: process.env.MAIL_FROM_NAME || 'Raj Homes',
  MAIL_FROM_ADDRESS: process.env.MAIL_FROM_ADDRESS || process.env.SMTP_USER || '',

  // How many days after generation a bill is due
  BILL_DUE_DAYS: Number(process.env.BILL_DUE_DAYS) || 7,

  // Reminder behaviour: up to this many reminders, at least this many hours apart
  REMINDER_MAX_COUNT: Number(process.env.REMINDER_MAX_COUNT) || 3,
  REMINDER_INTERVAL_HOURS: Number(process.env.REMINDER_INTERVAL_HOURS) || 24,

  // When the daily reminder sweep runs (cron expression, default 9:00 AM every day)
  REMINDER_CRON_SCHEDULE: process.env.REMINDER_CRON_SCHEDULE || '0 9 * * *'
};
