const { wrapEmailLayout, billFigureTable } = require('./emailLayout');

// data: { tenantName, roomNumber, monthYear, previousReading, currentReading,
//         unitsConsumed, ratePerUnit, electricityAmount, rentAmount, totalAmount, dueDate }
function billGeneratedEmail(data) {
  const bodyHtml = `
    <h2 style="margin:0 0 8px;font-size:20px;color:#1B2436;">Your bill for ${data.monthYear} is ready</h2>
    <p style="margin:0 0 4px;font-size:14px;color:#1B2436;">Hi ${data.tenantName},</p>
    <p style="margin:0 0 16px;font-size:14px;color:#5B6472;">
      Here is your electricity and rent bill for Room ${data.roomNumber} at Raj Homes.
    </p>

    ${billFigureTable(data)}

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0;background-color:#E9D3A4;border-radius:6px;">
      <tr>
        <td style="padding:14px 16px;font-size:13px;color:#1B2436;">
          <strong>Due date:</strong> ${data.dueDate}<br/>
          <strong>Status:</strong> Pending
        </td>
      </tr>
    </table>

    <p style="margin:0;font-size:13px;color:#5B6472;">
      Please make the payment before the due date. You'll receive a receipt by email as soon as it's marked paid.
    </p>
  `;

  return {
    subject: `Raj Homes — Bill generated for Room ${data.roomNumber} (${data.monthYear})`,
    html: wrapEmailLayout({
      title: 'Bill generated',
      preheader: `Your ${data.monthYear} bill of ₹${data.totalAmount} is ready.`,
      bodyHtml
    })
  };
}

module.exports = billGeneratedEmail;
