import { useEffect, useState } from 'react';
import Modal from './Modal';
import { TenantAPI } from '../api/api';
import { formatDate, formatMonth, todayString } from '../utils/dates';

// Vacate a room: pick the last date of stay, see whether everything is settled,
// then confirm. If something is outstanding the user must explicitly tick
// "leave with dues pending" - that outcome is saved in the room history.
export default function VacateDialog({ tenant, onDone, onCancel }) {
  const [date, setDate] = useState(todayString());
  const [settlement, setSettlement] = useState(null);
  const [checking, setChecking] = useState(true);
  const [allowUnsettled, setAllowUnsettled] = useState(false);
  const [error, setError] = useState('');
  const [dateError, setDateError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!date) {
      setDateError('Last date of stay is required');
      return;
    }
    if (date < tenant.move_in_date) {
      setDateError(`Cannot be before the move-in date (${formatDate(tenant.move_in_date)})`);
      return;
    }
    setDateError('');
    setChecking(true);
    setAllowUnsettled(false);
    TenantAPI.getSettlement(tenant.id, date)
      .then((res) => setSettlement(res.data.data))
      .catch(() => setError('Could not check the settlement status.'))
      .finally(() => setChecking(false));
  }, [date, tenant.id, tenant.move_in_date]);

  const canVacate = !dateError && !checking && settlement && (settlement.settled || allowUnsettled);

  const handleVacate = async () => {
    setBusy(true);
    setError('');
    try {
      await TenantAPI.checkout(tenant.id, date, allowUnsettled);
      onDone(date);
    } catch (err) {
      setError(err?.response?.data?.errors?.move_out_date || err?.response?.data?.message || 'Could not vacate the room.');
      setBusy(false);
    }
  };

  return (
    <Modal title="Vacate room" onClose={() => !busy && onCancel()}>
      <div className="space-y-4">
        <p className="text-sm text-ink">
          <strong>{tenant.name}</strong> moved in on {formatDate(tenant.move_in_date)}. Their record, documents and bill
          history stay saved.
        </p>

        <label className="block">
          <span className="text-xs font-medium uppercase tracking-wide text-slate">Last date of stay</span>
          <input
            type="date"
            className={`input mt-1 ${dateError ? 'input-error' : ''}`}
            value={date}
            min={tenant.move_in_date}
            onChange={(e) => setDate(e.target.value)}
          />
          {dateError && <span className="field-error">{dateError}</span>}
        </label>

        <div>
          <div className="text-xs font-medium uppercase tracking-wide text-slate mb-2">Settlement check</div>
          {checking && !dateError ? (
            <div className="text-sm text-slate">Checking…</div>
          ) : settlement && !dateError ? (
            <div className="space-y-2 text-sm">
              <CheckRow
                ok={settlement.pending_bills.length === 0}
                okText="All issued bills are paid"
                badText={`${settlement.pending_bills.length} unpaid bill${settlement.pending_bills.length === 1 ? '' : 's'} — ₹${settlement.total_due} due`}
              />
              {settlement.pending_bills.length > 0 && (
                <ul className="ml-6 text-xs font-mono text-slate space-y-0.5">
                  {settlement.pending_bills.map((b) => (
                    <li key={b.id}>
                      {formatMonth(b.month_year)} · ₹{b.total_amount}
                    </li>
                  ))}
                </ul>
              )}
              <CheckRow
                ok={!settlement.unbilled_month}
                okText={`Electricity for ${formatMonth(date)} has been billed`}
                badText={`No electricity bill generated yet for ${formatMonth(settlement.unbilled_month)}`}
              />
            </div>
          ) : null}
        </div>

        {settlement && !settlement.settled && !dateError && (
          <label className="flex items-start gap-2 text-sm bg-rust-light text-rust rounded-md px-3 py-2 cursor-pointer">
            <input
              type="checkbox"
              className="mt-1"
              checked={allowUnsettled}
              onChange={(e) => setAllowUnsettled(e.target.checked)}
            />
            <span>Vacate anyway with these items unsettled. This is recorded in the room history.</span>
          </label>
        )}

        {error && <div className="bg-rust-light text-rust rounded-md px-3 py-2 text-sm">{error}</div>}

        <div className="flex justify-end gap-2">
          <button onClick={onCancel} disabled={busy} className="btn-ghost">Cancel</button>
          <button onClick={handleVacate} disabled={!canVacate || busy} className="btn-danger">
            {busy ? 'Vacating…' : 'Vacate room'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

function CheckRow({ ok, okText, badText }) {
  return (
    <div className={`flex items-start gap-2 ${ok ? 'text-moss' : 'text-rust'}`}>
      <span className="font-mono">{ok ? '✓' : '✕'}</span>
      <span>{ok ? okText : badText}</span>
    </div>
  );
}
