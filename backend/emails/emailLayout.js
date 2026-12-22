// A small, dependency-free HTML wrapper shared by every billing email. Keeping
// the layout here means the three templates only ever describe their own
// content, never re-implement the header/footer/styling.
function wrapEmailLayout({ title, preheader, bodyHtml }) {
  return `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${title}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#F2F4F1;font-family:Arial,Helvetica,sans-serif;color:#1B2436;">
    <span style="display:none;font-size:1px;color:#F2F4F1;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;">
      ${preheader || ''}
    </span>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#F2F4F1;padding:24px 0;">
      <tr>
        <td align="center">
          <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:8px;overflow:hidden;max-width:600px;width:100%;">
            <tr>
              <td style="background-color:#1B2436;padding:20px 32px;">
                <span style="display:inline-block;width:28px;height:28px;background-color:#C68A2E;border-radius:6px;color:#1B2436;font-weight:bold;text-align:center;line-height:28px;font-size:16px;">R</span>
                <span style="color:#F2F4F1;font-size:18px;font-weight:600;margin-left:10px;">Raj Homes</span>
              </td>
            </tr>
            <tr>
              <td style="padding:32px;">
                ${bodyHtml}
              </td>
            </tr>
            <tr>
              <td style="padding:20px 32px;background-color:#F2F4F1;color:#5B6472;font-size:12px;">
                This is an automated message from Raj Homes. Please do not reply directly to this email.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

// Renders the previous/current/units/rate/rent/total figures as a consistent
// table block, reused by all three templates.
function billFigureTable({
  monthYear,
  previousReading,
  currentReading,
  unitsConsumed,
  ratePerUnit,
  electricityAmount,
  rentAmount,
  totalAmount
}) {
  const row = (label, value, bold) => `
    <tr>
      <td style="padding:8px 0;color:#5B6472;font-size:13px;border-bottom:1px solid #eee;">${label}</td>
      <td style="padding:8px 0;text-align:right;font-family:'Courier New',monospace;font-size:13px;border-bottom:1px solid #eee;${
        bold ? 'font-weight:bold;color:#1B2436;' : 'color:#1B2436;'
      }">${value}</td>
    </tr>`;

  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:16px 0;">
      ${row('Billing month', monthYear)}
      ${row('Previous meter reading', previousReading)}
      ${row('Current meter reading', currentReading)}
      ${row('Units consumed', unitsConsumed)}
      ${row('Electricity rate', `₹${ratePerUnit}/unit`)}
      ${row('Electricity amount', `₹${electricityAmount}`)}
      ${row('Rent', `₹${rentAmount}`)}
      ${row('Total amount', `₹${totalAmount}`, true)}
    </table>`;
}

module.exports = { wrapEmailLayout, billFigureTable };
