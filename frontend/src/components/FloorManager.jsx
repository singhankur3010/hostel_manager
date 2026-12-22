import { useEffect, useState } from 'react';
import { FloorAPI } from '../api/api';
import Modal from './Modal';
import { validateFloorName } from '../utils/validation';

// Add / rename / delete floors. onChanged fires after any successful change so
// the parent can refresh its room list (renaming a floor renames it on rooms).
export default function FloorManager({ onChanged, onClose }) {
  const [floors, setFloors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [newName, setNewName] = useState('');
  const [newError, setNewError] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editError, setEditError] = useState('');

  const [rowError, setRowError] = useState({}); // floorId -> message

  // Delete dialog: { floor, step: 'choose' | 'confirmForce', error }
  const [deleteDlg, setDeleteDlg] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = async () => {
    try {
      const res = await FloorAPI.getAll();
      setFloors(res.data.data);
    } catch {
      setError('Could not load floors.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const apiMessage = (err, fallback) =>
    err?.response?.data?.errors?.name || err?.response?.data?.message || fallback;

  const handleAdd = async (e) => {
    e.preventDefault();
    const msg = validateFloorName(newName, floors);
    if (msg) return setNewError(msg);
    try {
      await FloorAPI.create(newName.trim());
      setNewName('');
      setNewError('');
      await load();
      onChanged?.();
    } catch (err) {
      setNewError(apiMessage(err, 'Could not add floor.'));
    }
  };

  const startEdit = (floor) => {
    setEditingId(floor.id);
    setEditName(floor.name);
    setEditError('');
  };

  const handleSave = async (floor) => {
    const msg = validateFloorName(editName, floors, floor.id);
    if (msg) return setEditError(msg);
    try {
      await FloorAPI.update(floor.id, editName.trim());
      setEditingId(null);
      await load();
      onChanged?.();
    } catch (err) {
      setEditError(apiMessage(err, 'Could not update floor.'));
    }
  };

  const handleDelete = (floor) => setDeleteDlg({ floor, step: 'choose', error: '' });

  const runDelete = async (force) => {
    const { floor } = deleteDlg;
    setDeleting(true);
    try {
      await FloorAPI.remove(floor.id, force);
      setDeleteDlg(null);
      await load();
      onChanged?.();
    } catch (err) {
      setDeleteDlg((d) => ({
        ...d,
        step: 'choose',
        error: apiMessage(err, 'Could not delete this floor.')
      }));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      {error && <div className="text-sm text-rust">{error}</div>}

      {loading ? (
        <div className="text-slate text-sm">Loading floors…</div>
      ) : (
        <ul className="divide-y divide-ink/10 border border-ink/10 rounded-md bg-white">
          {floors.map((floor) => (
            <li key={floor.id} className="px-4 py-2">
              {editingId === floor.id ? (
                <div>
                  <div className="flex gap-2">
                    <input
                      className={`input flex-1 ${editError ? 'input-error' : ''}`}
                      value={editName}
                      onChange={(e) => {
                        setEditName(e.target.value);
                        setEditError('');
                      }}
                      onKeyDown={(e) => e.key === 'Enter' && handleSave(floor)}
                      autoFocus
                    />
                    <button onClick={() => handleSave(floor)} className="btn-primary !px-3 !py-1">Save</button>
                    <button onClick={() => setEditingId(null)} className="btn-ghost !px-3 !py-1">Cancel</button>
                  </div>
                  {editError && <div className="text-xs text-rust mt-1">{editError}</div>}
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <span className="text-ink">{floor.name}</span>
                    <span className="ml-2 text-xs font-mono text-slate">
                      {floor.room_count} room{floor.room_count === 1 ? '' : 's'}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => startEdit(floor)} className="btn-ghost !px-3 !py-1">Edit</button>
                    <button onClick={() => handleDelete(floor)} className="btn-danger !px-3 !py-1">Delete</button>
                  </div>
                </div>
              )}
              {rowError[floor.id] && <div className="text-xs text-rust mt-1">{rowError[floor.id]}</div>}
            </li>
          ))}
          {floors.length === 0 && <li className="px-4 py-4 text-sm text-slate italic">No floors yet.</li>}
        </ul>
      )}

      <form onSubmit={handleAdd} noValidate>
        <label className="block text-xs uppercase tracking-wider text-slate font-semibold mb-1">Add a floor</label>
        <div className="flex gap-2">
          <input
            className={`input flex-1 ${newError ? 'input-error' : ''}`}
            value={newName}
            onChange={(e) => {
              setNewName(e.target.value);
              setNewError('');
            }}
            placeholder="e.g. 4th Floor"
          />
          <button type="submit" className="btn-primary">Add</button>
        </div>
        {newError && <div className="text-xs text-rust mt-1">{newError}</div>}
      </form>

      <div className="flex justify-end pt-1">
        <button onClick={onClose} className="btn-ghost">Close</button>
      </div>

      {deleteDlg && (
        <Modal
          title={deleteDlg.step === 'confirmForce' ? 'Permanently delete?' : 'Delete floor'}
          onClose={() => !deleting && setDeleteDlg(null)}
        >
          {deleteDlg.step === 'choose' ? (
            <div className="space-y-4">
              <p className="text-sm text-ink">
                Delete <strong>{deleteDlg.floor.name}</strong>?
                {deleteDlg.floor.room_count > 0 && (
                  <> It has {deleteDlg.floor.room_count} room{deleteDlg.floor.room_count === 1 ? '' : 's'}.</>
                )}
              </p>
              {deleteDlg.error && (
                <div className="bg-rust-light text-rust rounded-md px-3 py-2 text-sm">{deleteDlg.error}</div>
              )}
              <div className="flex justify-end gap-2">
                <button onClick={() => setDeleteDlg(null)} disabled={deleting} className="btn-ghost">Cancel</button>
                <button onClick={() => runDelete(false)} disabled={deleting} className="btn-danger">
                  {deleting ? 'Deleting…' : 'Delete'}
                </button>
                <button
                  onClick={() => setDeleteDlg((d) => ({ ...d, step: 'confirmForce', error: '' }))}
                  disabled={deleting}
                  className="btn-primary !bg-rust"
                >
                  Force delete
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-sm text-ink">
                This will <strong>permanently delete {deleteDlg.floor.name}</strong>
                {deleteDlg.floor.room_count > 0 && (
                  <> and its {deleteDlg.floor.room_count} room{deleteDlg.floor.room_count === 1 ? '' : 's'}, including all
                  tenants, electricity bills and uploaded documents for those rooms</>
                )}
                . This cannot be undone. Are you sure?
              </p>
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setDeleteDlg((d) => ({ ...d, step: 'choose' }))}
                  disabled={deleting}
                  className="btn-ghost"
                >
                  No
                </button>
                <button onClick={() => runDelete(true)} disabled={deleting} className="btn-primary !bg-rust">
                  {deleting ? 'Deleting…' : 'Yes, delete permanently'}
                </button>
              </div>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
