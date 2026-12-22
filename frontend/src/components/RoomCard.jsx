import { useNavigate } from 'react-router-dom';

export default function RoomCard({ room }) {
  const navigate = useNavigate();
  const occupied = room.status === 'occupied';

  return (
    <button
      onClick={() => navigate(`/room/${room.id}`)}
      className="plate w-full text-left p-4 pt-5 focus:outline-none focus-visible:ring-2 focus-visible:ring-brass"
    >
      <div className="flex items-start justify-between">
        <div className="font-display text-2xl font-600 text-ink tracking-wide">
          {room.room_number}
        </div>
        <span
          className={`tag-hook text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-sm ${
            occupied ? 'bg-brass-light text-brass' : 'bg-moss-light text-moss'
          }`}
        >
          {occupied ? 'In Use' : 'Vacant'}
        </span>
      </div>

      <div className="mt-2 text-xs font-mono text-slate">₹{room.rent} / month</div>

      <div className="mt-3 h-px bg-ink/10" />

      <div className="mt-3 min-h-[2.25rem]">
        {occupied && room.current_tenant ? (
          <div>
            <div className="text-sm font-medium text-ink truncate">{room.current_tenant.name}</div>
            <div className="text-xs text-slate font-mono">{room.current_tenant.phone}</div>
          </div>
        ) : (
          <div className="text-xs text-slate italic">No resident allocated</div>
        )}
      </div>
    </button>
  );
}
