const { wrapEmailLayout, billFigureTable } = require('./emailLayout');

// data: same shape as billGeneratedEmail, plus paidAt (formatted string)
function receiptEmail(data) {
  const bodyHtml = `
    <h2 style="margin:0 0 8px;font-size:20px;color:#3F7D58;">Payment received — thank you!</h2>
    <p style="margin:0 0 4px;font-size:14px;color:#1B2436;">Hi ${data.tenantName},</p>
    <p style="margin:0 0 16px;font-size:14px;color:#5B6472;">
      This confirms we've received your payment for Room ${data.roomNumber} (${data.monthYear}).
      Here is your receipt.
    </p>

    ${billFigureTable(data)}

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0;background-color:#D7E7DC;border-radius:6px;">
      <tr>
        <td style="padding:14px 16px;font-size:13px;color:#3F7D58;">
          <strong>Total paid:</strong> ₹${data.totalAmount}<br/>
          <strong>Paid on:</strong> ${data.paidAt}<br/>
          <strong>Status:</strong> Paid
        </td>
      </tr>
    </table>

    <p style="margin:0;font-size:13px;color:#5B6472;">
      Keep this email as your receipt for Room ${data.roomNumber}, ${data.monthYear}.
    </p>
  `;

  return {
    subject: `Raj Homes — Payment receipt for Room ${data.roomNumber} (${data.monthYear})`,
    html: wrapEmailLayout({
      title: 'Payment receipt',
      preheader: `Receipt: ₹${data.totalAmount} paid on ${data.paidAt}.`,
      bodyHtml
    })
  };
}

module.exports = receiptEmail;
