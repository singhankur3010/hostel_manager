import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { RoomAPI } from '../api/api';
import Modal from '../components/Modal';
import RoomForm from '../components/RoomForm';
import ConfirmDialog from '../components/ConfirmDialog';
import FloorManager from '../components/FloorManager';

export default function RoomManagement() {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [notice, setNotice] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [showFloors, setShowFloors] = useState(false);
  const [editingRoom, setEditingRoom] = useState(null); // null = create mode
  const [deleteError, setDeleteError] = useState({}); // roomId -> message
  const [roomToDelete, setRoomToDelete] = useState(null);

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

  const openCreate = () => {
    setEditingRoom(null);
    setShowForm(true);
  };

  const openEdit = (room) => {
    setEditingRoom(room);
    setShowForm(true);
  };

  const handleSubmit = async (payload) => {
    if (editingRoom) {
      await RoomAPI.update(editingRoom.id, payload);
      setNotice(`Room ${payload.room_number} updated.`);
    } else {
      await RoomAPI.create(payload);
      setNotice(`Room ${payload.room_number} created.`);
    }
    setShowForm(false);
    load();
  };

  const handleDelete = (room) => setRoomToDelete(room);

  const confirmDelete = async () => {
    const room = roomToDelete;
    setRoomToDelete(null);
    setDeleteError((prev) => ({ ...prev, [room.id]: '' }));
    try {
      await RoomAPI.remove(room.id);
      setNotice(`Room ${room.room_number} deleted.`);
      load();
    } catch (err) {
      setDeleteError((prev) => ({
        ...prev,
        [room.id]: err?.response?.data?.message || 'Could not delete this room.'
      }));
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-5 md:px-8 py-8">
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <div className="text-xs uppercase tracking-[0.2em] text-brass font-semibold mb-1">Property Setup</div>
          <h1 className="font-display text-3xl md:text-4xl text-ink">Manage Rooms</h1>
          <p className="text-slate mt-2 max-w-xl text-sm">
            Add new rooms, update rent or electricity rate, or remove a room that has never housed a resident.
          </p>
        </div>
        <div className="flex gap-2 shrink-0">
          <button onClick={() => setShowFloors(true)} className="btn-ghost">Manage floors</button>
          <button onClick={openCreate} className="btn-primary">+ Add room</button>
        </div>
      </div>

      {notice && <div className="bg-moss-light text-moss rounded-md px-4 py-2 text-sm mb-6">{notice}</div>}
      {errorMsg && <div className="bg-rust-light text-rust rounded-md px-4 py-3 text-sm mb-6">{errorMsg}</div>}

      {loading ? (
        <div className="text-slate">Loading rooms…</div>
      ) : (
        <div className="overflow-x-auto rounded-md border border-ink/10">
          <table className="w-full text-sm bg-white">
            <thead>
              <tr className="bg-ink text-paper text-left">
                <th className="px-4 py-2 font-medium">Room</th>
                <th className="px-4 py-2 font-medium">Floor</th>
                <th className="px-4 py-2 font-medium">Status</th>
                <th className="px-4 py-2 font-medium text-right">Rent</th>
                <th className="px-4 py-2 font-medium text-right">Rate/unit</th>
                <th className="px-4 py-2 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rooms.map((room, i) => (
                <tr key={room.id} className={i % 2 === 0 ? 'bg-white' : 'bg-paper'}>
                  <td className="px-4 py-2 font-mono">
                    <Link to={`/room/${room.id}`} className="hover:text-brass hover:underline">
                      {room.room_number}
                    </Link>
                  </td>
                  <td className="px-4 py-2">{room.floor}</td>
                  <td className="px-4 py-2">
                    <span
                      className={`text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-sm ${
                        room.status === 'occupied' ? 'bg-brass-light text-brass' : 'bg-moss-light text-moss'
                      }`}
                    >
                      {room.status === 'occupied' ? 'In use' : 'Vacant'}
                    </span>
                  </td>
                  <td className="px-4 py-2 text-right font-mono">₹{room.rent}</td>
                  <td className="px-4 py-2 text-right font-mono">₹{room.rate_per_unit}</td>
                  <td className="px-4 py-2 text-right">
                    <div className="flex justify-end gap-2">
                      <button onClick={() => openEdit(room)} className="btn-ghost !px-3 !py-1">Edit</button>
                      <button onClick={() => handleDelete(room)} className="btn-danger !px-3 !py-1">Delete</button>
                    </div>
                    {deleteError[room.id] && (
                      <div className="text-xs text-rust mt-1 max-w-xs ml-auto text-right">{deleteError[room.id]}</div>
                    )}
                  </td>
                </tr>
              ))}
              {rooms.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate italic">No rooms yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {showForm && (
        <Modal title={editingRoom ? `Edit room ${editingRoom.room_number}` : 'Add a new room'} onClose={() => setShowForm(false)}>
          <RoomForm room={editingRoom} onSubmit={handleSubmit} onCancel={() => setShowForm(false)} />
        </Modal>
      )}

      {roomToDelete && (
        <ConfirmDialog
          title="Delete room"
          message={`Delete room ${roomToDelete.room_number}? This only works if it has never had a resident.`}
          confirmLabel="Delete"
          danger
          onConfirm={confirmDelete}
          onCancel={() => setRoomToDelete(null)}
        />
      )}

      {showFloors && (
        <Modal title="Manage floors" onClose={() => setShowFloors(false)}>
          <FloorManager onChanged={load} onClose={() => setShowFloors(false)} />
        </Modal>
      )}
    </div>
  );
}
