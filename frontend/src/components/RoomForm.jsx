import { useEffect, useState } from 'react';
import Field from './Field';
import { FloorAPI } from '../api/api';
import { FLOOR_OPTIONS } from '../utils/constants';
import { isValidRoomNumber, isPositiveNumber, validateFloorName, validateForm } from '../utils/validation';

const ADD_FLOOR = '__add_floor__';

const VALIDATORS = {
  room_number: [isValidRoomNumber],
  floor: [(v) => (v ? '' : 'Floor is required')],
  rent: [(v) => isPositiveNumber(v, 'Rent')],
  rate_per_unit: [(v) => isPositiveNumber(v, 'Electricity rate')]
};

export default function RoomForm({ room, onSubmit, onCancel }) {
  const [form, setForm] = useState({
    room_number: room?.room_number || '',
    floor: room?.floor || FLOOR_OPTIONS[0],
    rent: room?.rent ?? '',
    rate_per_unit: room?.rate_per_unit ?? ''
  });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Floor master list (falls back to the built-in floors if the API is unreachable)
  const [floors, setFloors] = useState(FLOOR_OPTIONS.map((name, i) => ({ id: `d${i}`, name })));
  const [addingFloor, setAddingFloor] = useState(false);
  const [newFloor, setNewFloor] = useState('');
  const [newFloorError, setNewFloorError] = useState('');

  useEffect(() => {
    FloorAPI.getAll()
      .then((res) => setFloors(res.data.data))
      .catch(() => {});
  }, []);

  const floorNames = floors.map((f) => f.name);

  const handleFloorChange = (e) => {
    if (e.target.value === ADD_FLOOR) {
      setAddingFloor(true);
      return;
    }
    setAddingFloor(false);
    update('floor')(e);
  };

  const handleAddFloor = async () => {
    const msg = validateFloorName(newFloor, floors);
    if (msg) return setNewFloorError(msg);
    try {
      const res = await FloorAPI.create(newFloor.trim());
      const created = res.data.data;
      setFloors((f) => [...f, created]);
      setForm((f) => ({ ...f, floor: created.name }));
      setErrors((prev) => ({ ...prev, floor: undefined }));
      setAddingFloor(false);
      setNewFloor('');
      setNewFloorError('');
    } catch (err) {
      setNewFloorError(
        err?.response?.data?.errors?.name || err?.response?.data?.message || 'Could not add floor.'
      );
    }
  };

  const update = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');

    const fieldErrors = validateForm(form, VALIDATORS);
    if (Object.keys(fieldErrors).length > 0) {
      setErrors(fieldErrors);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        ...form,
        rent: Number(form.rent),
        rate_per_unit: Number(form.rate_per_unit)
      });
    } catch (err) {
      const apiErrors = err?.response?.data?.errors;
      if (apiErrors) {
        setErrors(apiErrors);
        setSubmitError('Please fix the highlighted fields.');
      } else {
        setSubmitError(err?.response?.data?.message || 'Something went wrong. Please try again.');
      }
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Room number" required error={errors.room_number}>
          <input
            className={`input font-mono ${errors.room_number ? 'input-error' : ''}`}
            value={form.room_number}
            onChange={update('room_number')}
            placeholder="e.g. 314"
          />
        </Field>
        <Field label="Floor" required error={errors.floor}>
          <select
            className={`input ${errors.floor ? 'input-error' : ''}`}
            value={addingFloor ? ADD_FLOOR : form.floor}
            onChange={handleFloorChange}
          >
            {floorNames.map((f) => (
              <option key={f} value={f}>{f}</option>
            ))}
            {!floorNames.includes(form.floor) && <option value={form.floor}>{form.floor}</option>}
            <option value={ADD_FLOOR}>+ Add more floor…</option>
          </select>
        </Field>
      </div>

      {addingFloor && (
        <div className="rounded-md border border-brass/40 bg-brass-light/30 p-3">
          <label className="block text-xs uppercase tracking-wider text-slate font-semibold mb-1">New floor name</label>
          <div className="flex gap-2">
            <input
              className={`input flex-1 ${newFloorError ? 'input-error' : ''}`}
              value={newFloor}
              onChange={(e) => {
                setNewFloor(e.target.value);
                setNewFloorError('');
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddFloor();
                }
              }}
              placeholder="e.g. 4th Floor"
              autoFocus
            />
            <button type="button" onClick={handleAddFloor} className="btn-primary">Add floor</button>
            <button
              type="button"
              onClick={() => {
                setAddingFloor(false);
                setNewFloor('');
                setNewFloorError('');
              }}
              className="btn-ghost"
            >
              Cancel
            </button>
          </div>
          {newFloorError && <div className="text-xs text-rust mt-1">{newFloorError}</div>}
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        <Field label="Monthly rent (₹)" required error={errors.rent}>
          <input
            className={`input font-mono ${errors.rent ? 'input-error' : ''}`}
            type="number"
            min="1"
            step="1"
            value={form.rent}
            onChange={update('rent')}
            placeholder="e.g. 7000"
          />
        </Field>
        <Field label="Electricity rate (₹/unit)" required error={errors.rate_per_unit}>
          <input
            className={`input font-mono ${errors.rate_per_unit ? 'input-error' : ''}`}
            type="number"
            min="0.01"
            step="0.01"
            value={form.rate_per_unit}
            onChange={update('rate_per_unit')}
            placeholder="e.g. 8"
          />
        </Field>
      </div>

      {submitError && <div className="text-sm text-rust">{submitError}</div>}

      <div className="flex justify-end gap-3 pt-2">
        <button type="button" onClick={onCancel} className="btn-ghost">Cancel</button>
        <button type="submit" disabled={submitting} className="btn-primary">
          {submitting ? 'Saving…' : room ? 'Save changes' : 'Create room'}
        </button>
      </div>
    </form>
  );
}
