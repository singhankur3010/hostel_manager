import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { RoomAPI, TenantAPI } from '../api/api';
import { formatDate, formatMonth, monthsStayed, todayString } from '../utils/dates';

export default function TenantHistory() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [room, setRoom] = useState(null);
  const [tenants, setTenants] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [roomRes, historyRes] = await Promise.all([
          RoomAPI.getById(id),
          TenantAPI.getRoomHistory(id)
        ]);
        setRoom(roomRes.data.data);
        setTenants(historyRes.data.data);
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  if (loading) return <div className="max-w-4xl mx-auto px-5 py-10 text-slate">Loading history…</div>;

  return (
    <div className="max-w-4xl mx-auto px-5 md:px-8 py-8">
      <button onClick={() => navigate(`/room/${id}`)} className="text-sm text-slate hover:text-ink mb-6 inline-flex items-center gap-1">
        ← Back to room {room?.room_number}
      </button>

      <div className="mb-6">
        <div className="text-xs uppercase tracking-[0.2em] text-brass font-semibold mb-1">{room?.floor}</div>
        <h1 className="font-display text-3xl text-ink">Resident history — Room {room?.room_number}</h1>
        <p className="text-slate mt-2 text-sm">Everyone who has stayed in this room, from their first month to their last, most recent first.</p>
      </div>

      {tenants.length === 0 ? (
        <div className="text-sm text-slate italic border border-dashed border-ink/15 rounded-md px-4 py-6 text-center">
          No residents recorded for this room yet.
        </div>
      ) : (
        <div className="space-y-3">
          {tenants.map((t) => {
            const endDate = t.move_out_date || todayString();
            const months = monthsStayed(t.move_in_date, endDate);
            return (
              <div key={t.id} className="plate p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-ink">{t.name}</span>
                      {t.is_active ? (
                        <span className="text-[10px] uppercase font-mono tracking-wide bg-brass-light text-brass px-2 py-0.5 rounded-sm">
                          Current
                        </span>
                      ) : (
                        <span
                          className={`text-[10px] uppercase font-mono tracking-wide px-2 py-0.5 rounded-sm ${
                            t.settlement_status === 'dues_pending' ? 'bg-rust-light text-rust' : 'bg-moss-light text-moss'
                          }`}
                        >
                          {t.settlement_status === 'dues_pending'
                            ? `Left · ₹${t.dues_at_checkout} dues pending`
                            : t.settlement_status === 'settled'
                            ? 'Left · settled'
                            : 'Left'}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate font-mono mt-0.5">
                      {t.phone}
                      {t.email ? ` · ${t.email}` : ''}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-sm text-ink">
                      {formatMonth(t.move_in_date)} → {t.is_active ? 'Present' : formatMonth(t.move_out_date)}
                    </div>
                    <div className="text-xs text-slate font-mono">
                      {months} month{months === 1 ? '' : 's'}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-2 text-xs mt-3 pt-3 border-t border-ink/10">
                  <Stat label="Moved in" value={formatDate(t.move_in_date)} />
                  <Stat label="Last date of stay" value={t.is_active ? 'Still staying' : formatDate(t.move_out_date)} />
                  <Stat label="Bills / units" value={`${t.bill_count} / ${t.units_total}`} />
                  <Stat
                    label="Billed · pending"
                    value={`₹${t.total_billed} · ₹${t.pending_due}`}
                    warn={Number(t.pending_due) > 0}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, warn }) {
  return (
    <div>
      <div className="uppercase tracking-wide text-slate">{label}</div>
      <div className={`font-mono ${warn ? 'text-rust' : 'text-ink'}`}>{value}</div>
    </div>
  );
}
