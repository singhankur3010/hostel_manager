import { useEffect, useState } from 'react';
import { BillAPI } from '../api/api';

const currentMonth = () => new Date().toISOString().slice(0, 7);

export default function MeterSheet() {
  const [month, setMonth] = useState(currentMonth());
  const [sheet, setSheet] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    load();
  }, [month]);

  const load = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await BillAPI.getMeterSheet(month);
      setSheet(res.data.data);
    } catch (err) {
      setErrorMsg('Could not load the meter sheet.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-5 md:px-8 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6 no-print">
        <div>
          <div className="text-xs uppercase tracking-[0.2em] text-brass font-semibold mb-1">Monthly Round</div>
          <h1 className="font-display text-3xl md:text-4xl text-ink">Meter Reading Sheet</h1>
          <p className="text-slate mt-2 max-w-xl text-sm">
            Generated from every room currently in the system — add or remove rooms in{' '}
            <span className="font-medium text-ink">Manage Rooms</span> and this sheet updates automatically.
          </p>
        </div>
        <div className="flex items-end gap-3">
          <label className="block">
            <span className="text-xs font-medium uppercase tracking-wide text-slate">Month</span>
            <input
              type="month"
              className="input mt-1"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
            />
          </label>
          <button onClick={() => window.print()} className="btn-accent">Print / Save as PDF</button>
        </div>
      </div>

      {loading && <div className="text-slate no-print">Loading sheet…</div>}
      {errorMsg && <div className="bg-rust-light text-rust rounded-md px-4 py-3 text-sm mb-6 no-print">{errorMsg}</div>}

      {!loading && !errorMsg && sheet && (
        <div className="print-sheet bg-white rounded-lg border border-ink/10 p-6">
          <div className="hidden print:block mb-4">
            <h2 className="font-display text-2xl text-ink">Raj Homes — Meter Reading Sheet</h2>
            <p className="text-sm text-slate">Month: {sheet.month} · {sheet.total_rooms} rooms</p>
          </div>

          {Object.entries(sheet.floors).map(([floor, rows]) => (
            <div key={floor} className="mb-8 last:mb-0">
              <h3 className="font-display text-lg text-ink mb-2">{floor}</h3>
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b-2 border-ink/20 text-left">
                    <th className="py-2 pr-2 font-medium">Room</th>
                    <th className="py-2 pr-2 font-medium">Resident</th>
                    <th className="py-2 pr-2 font-medium text-right">Previous reading</th>
                    <th className="py-2 pr-2 font-medium text-right">Current reading</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.room_id} className="border-b border-ink/10">
                      <td className="py-2 pr-2 font-mono">{row.room_number}</td>
                      <td className="py-2 pr-2">
                        {row.tenant_name || <span className="text-slate italic">Vacant</span>}
                        {row.already_billed_for_target_month && (
                          <span className="ml-2 text-[10px] uppercase font-mono text-moss">billed</span>
                        )}
                      </td>
                      <td className="py-2 pr-2 text-right font-mono">
                        {row.is_vacant ? <span className="text-slate italic">Vacant</span>
                          : row.previous_reading !== null ? row.previous_reading : '—'}
                      </td>
                      <td className="py-2 pr-2 text-right font-mono">
                        {row.is_vacant ? <span className="text-slate italic">Vacant</span>
                          : row.current_reading !== null ? row.current_reading
                          : <span className="inline-block w-24 border-b border-ink/30">&nbsp;</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
