export default function BillHistoryTable({ bills, onMarkPaid }) {
  if (!bills || bills.length === 0) {
    return (
      <div className="text-sm text-slate italic border border-dashed border-ink/15 rounded-md px-4 py-6 text-center">
        No electricity readings recorded yet.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-md border border-ink/10">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-ink text-paper text-left">
            <th className="px-3 py-2 font-medium">Month</th>
            <th className="px-3 py-2 font-medium">Resident</th>
            <th className="px-3 py-2 font-medium text-right">Previous</th>
            <th className="px-3 py-2 font-medium text-right">Current</th>
            <th className="px-3 py-2 font-medium text-right">Units</th>
            <th className="px-3 py-2 font-medium text-right">Electricity</th>
            <th className="px-3 py-2 font-medium text-right">Rent</th>
            <th className="px-3 py-2 font-medium text-right">Total</th>
            <th className="px-3 py-2 font-medium">Status</th>
            <th className="px-3 py-2 font-medium"></th>
          </tr>
        </thead>
        <tbody>
          {bills.map((bill, i) => {
            const isPaid = bill.status === 'paid';
            return (
              <tr key={bill.id} className={i % 2 === 0 ? 'bg-white' : 'bg-paper'}>
                <td className="px-3 py-2 font-mono">{bill.month_year}</td>
                <td className="px-3 py-2">{bill.tenant?.name || '—'}</td>
                <td className="px-3 py-2 text-right font-mono">{bill.previous_reading}</td>
                <td className="px-3 py-2 text-right font-mono">{bill.current_reading}</td>
                <td className="px-3 py-2 text-right font-mono">{bill.units_consumed}</td>
                <td className="px-3 py-2 text-right font-mono">₹{bill.amount}</td>
                <td className="px-3 py-2 text-right font-mono">₹{bill.rent_amount}</td>
                <td className="px-3 py-2 text-right font-mono font-semibold">₹{bill.total_amount}</td>
                <td className="px-3 py-2">
                  <span
                    className={`text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-sm ${
                      isPaid ? 'bg-moss-light text-moss' : 'bg-brass-light text-brass'
                    }`}
                    title={isPaid && bill.paid_at ? `Paid on ${new Date(bill.paid_at).toLocaleString()}` : `Due ${bill.due_date || '—'}`}
                  >
                    {isPaid ? 'Paid' : 'Pending'}
                  </span>
                </td>
                <td className="px-3 py-2 text-right">
                  {!isPaid && onMarkPaid && (
                    <button onClick={() => onMarkPaid(bill)} className="btn-ghost !px-3 !py-1 text-moss hover:bg-moss-light">
                      Mark as Paid
                    </button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
