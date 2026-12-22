const { wrapEmailLayout, billFigureTable } = require('./emailLayout');

// data: same shape as billGeneratedEmail, plus reminderNumber and maxReminders
function reminderEmail(data, reminderNumber, maxReminders) {
  const bodyHtml = `
    <h2 style="margin:0 0 8px;font-size:20px;color:#B0473E;">Payment reminder (${reminderNumber}/${maxReminders})</h2>
    <p style="margin:0 0 4px;font-size:14px;color:#1B2436;">Hi ${data.tenantName},</p>
    <p style="margin:0 0 16px;font-size:14px;color:#5B6472;">
      This is a friendly reminder that your bill for Room ${data.roomNumber} (${data.monthYear}) is still
      marked <strong>Pending</strong>.
    </p>

    ${billFigureTable(data)}

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0;background-color:#EED3D0;border-radius:6px;">
      <tr>
        <td style="padding:14px 16px;font-size:13px;color:#B0473E;">
          <strong>Due date:</strong> ${data.dueDate}<br/>
          <strong>Amount due:</strong> ₹${data.totalAmount}
        </td>
      </tr>
    </table>

    <p style="margin:0;font-size:13px;color:#5B6472;">
      If you've already paid, please let the landlord know so it can be marked paid — you won't receive
      further reminders once that happens.
    </p>
  `;

  return {
    subject: `Reminder: Raj Homes bill for Room ${data.roomNumber} is still pending`,
    html: wrapEmailLayout({
      title: 'Payment reminder',
      preheader: `Reminder ${reminderNumber} of ${maxReminders} — ₹${data.totalAmount} due ${data.dueDate}.`,
      bodyHtml
    })
  };
}

module.exports = reminderEmail;
