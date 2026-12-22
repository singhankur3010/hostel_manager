const cron = require('node-cron');
const { Op } = require('sequelize');
const mailConfig = require('../config/mailConfig');
const { sendReminderEmail } = require('../services/emailService');

// Runs one pass over every still-pending bill and sends the next reminder to
// whichever ones are due for one. Exported on its own (separate from the cron
// registration) so it can also be triggered manually for testing.
async function runReminderSweep() {
  // Required here (not at module top) to avoid any load-order coupling with
  // the models barrel file - this module only needs models when it actually runs.
  const { ElectricityBill, Tenant, Room } = require('../models');

  const cutoff = new Date(Date.now() - mailConfig.REMINDER_INTERVAL_HOURS * 60 * 60 * 1000);

  const dueBills = await ElectricityBill.findAll({
    where: {
      status: 'pending',
      reminder_count: { [Op.lt]: mailConfig.REMINDER_MAX_COUNT },
      [Op.or]: [
        { last_reminder_at: null, generated_at: { [Op.lte]: cutoff } },
        { last_reminder_at: { [Op.lte]: cutoff } }
      ]
    },
    include: [
      { model: Tenant, as: 'tenant' },
      { model: Room, as: 'room' }
    ]
  });

  let sentCount = 0;

  for (const bill of dueBills) {
    if (!bill.tenant || !bill.room) continue; // defensive - data should always be present

    const reminderNumber = bill.reminder_count + 1;
    const result = await sendReminderEmail(bill, bill.tenant, bill.room, reminderNumber);

    // Reminder count/timestamp advance regardless of send success so a bad
    // email address can't wedge a bill into being reminded forever; the
    // failure is still logged by the email service itself.
    bill.reminder_count = reminderNumber;
    bill.last_reminder_at = new Date();
    await bill.save();

    if (result.sent) sentCount++;
  }

  console.log(`[reminders] Sweep complete: ${sentCount}/${dueBills.length} reminder email(s) sent.`);
  return { checked: dueBills.length, sent: sentCount };
}

function startReminderScheduler() {
  cron.schedule(mailConfig.REMINDER_CRON_SCHEDULE, () => {
    runReminderSweep().catch((err) => console.error('[reminders] Sweep failed:', err));
  });
  console.log(`[reminders] Scheduler started (${mailConfig.REMINDER_CRON_SCHEDULE}).`);
}

module.exports = { runReminderSweep, startReminderScheduler };
