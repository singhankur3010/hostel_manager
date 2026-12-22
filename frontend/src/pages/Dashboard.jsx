import { useEffect, useMemo, useState } from 'react';
import { RoomAPI } from '../api/api';
import RoomCard from '../components/RoomCard';

export default function Dashboard() {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    load();
  }, []);

  const load = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await RoomAPI.getAll();
      setRooms(res.data.data);
    } catch (err) {
      setErrorMsg('Could not reach the API. Is the backend server running?');
    } finally {
      setLoading(false);
    }
  };

  const floors = useMemo(() => {
    const grouped = {};
    rooms.forEach((r) => {
      grouped[r.floor] = grouped[r.floor] || [];
      grouped[r.floor].push(r);
    });
    return grouped;
  }, [rooms]);

  const stats = useMemo(() => {
    const occupied = rooms.filter((r) => r.status === 'occupied').length;
    return { total: rooms.length, occupied, vacant: rooms.length - occupied };
  }, [rooms]);

  return (
    <div className="max-w-6xl mx-auto px-5 md:px-8 py-8">
      <div className="mb-8">
        <div className="text-xs uppercase tracking-[0.2em] text-brass font-semibold mb-1">Property Overview</div>
        <h1 className="font-display text-3xl md:text-4xl text-ink">Building Directory</h1>
        <p className="text-slate mt-2 max-w-xl">
          Every room plate below shows who currently lives there and what the room rents for. Tap a room to manage its resident and electricity billing.
        </p>

        <div className="flex flex-wrap gap-3 mt-5">
          <StatPill label="Total rooms" value={stats.total} />
          <StatPill label="Occupied" value={stats.occupied} tone="brass" />
          <StatPill label="Vacant" value={stats.vacant} tone="moss" />
        </div>
      </div>

      {loading && <div className="text-slate">Loading directory…</div>}
      {errorMsg && (
        <div className="bg-rust-light text-rust rounded-md px-4 py-3 text-sm mb-6">{errorMsg}</div>
      )}

      {!loading && !errorMsg && rooms.length === 0 && (
        <div className="text-sm text-slate italic border border-dashed border-ink/15 rounded-md px-4 py-8 text-center">
          No rooms yet. Head to <span className="font-medium text-ink">Manage Rooms</span> to add the first one.
        </div>
      )}

      {!loading && !errorMsg && rooms.length > 0 && (
        <div className="space-y-10">
          {Object.entries(floors).map(([floor, floorRooms]) => (
            <section key={floor}>
              <div className="flex items-center gap-3 mb-4">
                <h2 className="font-display text-lg text-ink">{floor}</h2>
                <div className="flex-1 h-px bg-ink/10" />
                <span className="text-xs font-mono text-slate">{floorRooms.length} rooms</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {floorRooms.map((room) => (
                  <RoomCard key={room.id} room={room} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function StatPill({ label, value, tone }) {
  const toneClasses =
    tone === 'brass'
      ? 'bg-brass-light text-brass'
      : tone === 'moss'
      ? 'bg-moss-light text-moss'
      : 'bg-white text-ink';

  return (
    <div className={`rounded-full px-4 py-1.5 flex items-center gap-2 border border-ink/10 ${toneClasses}`}>
      <span className="font-mono font-semibold">{value}</span>
      <span className="text-xs uppercase tracking-wide opacity-80">{label}</span>
    </div>
  );
}
