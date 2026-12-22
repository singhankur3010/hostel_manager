import { useState } from 'react';
import Field from './Field';
import {
  isValidName,
  isValidPhone,
  isValidEmail,
  isValidDate,
  isNonNegativeNumber,
  validateForm
} from '../utils/validation';

const VALIDATORS = {
  name: [isValidName],
  phone: [isValidPhone],
  email: [isValidEmail],
  move_in_date: [isValidDate],
  initial_meter_reading: [(v) => isNonNegativeNumber(v, 'Starting meter reading')]
};

// Edit an existing resident's details. The starting meter reading is locked
// once a bill exists because the first bill was calculated from it.
export default function EditTenantForm({ tenant, readingLocked, onSubmit, onCancel }) {
  const [form, setForm] = useState({
    name: tenant.name || '',
    phone: tenant.phone || '',
    email: tenant.email || '',
    id_proof_number: tenant.id_proof_number || '',
    address: tenant.address || '',
    move_in_date: tenant.move_in_date || '',
    initial_meter_reading: tenant.initial_meter_reading ?? ''
  });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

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
      await onSubmit({ ...form, initial_meter_reading: Number(form.initial_meter_reading) });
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
        <Field label="Full name" required error={errors.name}>
          <input className={`input ${errors.name ? 'input-error' : ''}`} value={form.name} onChange={update('name')} />
        </Field>
        <Field label="Phone" required error={errors.phone}>
          <input
            className={`input ${errors.phone ? 'input-error' : ''}`}
            value={form.phone}
            onChange={update('phone')}
            inputMode="numeric"
            maxLength={10}
          />
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Field label="Email" error={errors.email}>
          <input
            className={`input ${errors.email ? 'input-error' : ''}`}
            type="email"
            value={form.email}
            onChange={update('email')}
          />
        </Field>
        <Field label="ID proof number" error={errors.id_proof_number}>
          <input className="input" value={form.id_proof_number} onChange={update('id_proof_number')} />
        </Field>
      </div>

      <Field label="Address" error={errors.address}>
        <textarea className="input" rows={2} value={form.address} onChange={update('address')} />
      </Field>

      <div className="grid grid-cols-2 gap-4">
        <Field label="Move-in date" required error={errors.move_in_date}>
          <input
            className={`input ${errors.move_in_date ? 'input-error' : ''}`}
            type="date"
            value={form.move_in_date}
            onChange={update('move_in_date')}
          />
        </Field>
        <Field label="Starting meter reading" required error={errors.initial_meter_reading}>
          <input
            className={`input font-mono ${errors.initial_meter_reading ? 'input-error' : ''}`}
            type="number"
            step="0.01"
            min="0"
            value={form.initial_meter_reading}
            onChange={update('initial_meter_reading')}
            disabled={readingLocked}
          />
          {readingLocked && (
            <p className="text-xs text-slate/70 mt-1">Locked — a bill has already been generated from it.</p>
          )}
        </Field>
      </div>

      {submitError && <div className="text-sm text-rust">{submitError}</div>}

      <div className="flex justify-end gap-3 pt-2">
        <button type="button" onClick={onCancel} className="btn-ghost">Cancel</button>
        <button type="submit" disabled={submitting} className="btn-primary">
          {submitting ? 'Saving…' : 'Save changes'}
        </button>
      </div>
    </form>
  );
}
