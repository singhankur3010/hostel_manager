import { useState } from 'react';
import Field from './Field';
import FileUploadField from './FileUploadField';
import { MAX_AADHAAR_FILES, MAX_SECURITY_RECEIPT_FILES } from '../utils/constants';
import {
  isValidName,
  isValidPhone,
  isValidEmail,
  isValidDate,
  isNonNegativeNumber,
  validateForm
} from '../utils/validation';

const today = () => new Date().toISOString().slice(0, 10);

const VALIDATORS = {
  name: [isValidName],
  phone: [isValidPhone],
  email: [isValidEmail],
  move_in_date: [isValidDate],
  initial_meter_reading: [(v) => isNonNegativeNumber(v, 'Starting meter reading')]
};

export default function TenantForm({ currentTenant, onSubmit, onCancel }) {
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    id_proof_number: '',
    address: '',
    move_in_date: today(),
    initial_meter_reading: ''
  });
  const [files, setFiles] = useState({ aadhaar: [], security_receipt: [] });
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
      await onSubmit(
        { ...form, initial_meter_reading: Number(form.initial_meter_reading) },
        files
      );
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
      {currentTenant && (
        <div className="text-sm bg-rust-light text-rust rounded-md px-3 py-2">
          This room currently houses <strong>{currentTenant.name}</strong>. Allocating a new
          resident will check them out automatically — their record and bill history stay saved.
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        <Field label="Full name" required error={errors.name}>
          <input
            className={`input ${errors.name ? 'input-error' : ''}`}
            value={form.name}
            onChange={update('name')}
            placeholder="Rajesh Kumar"
          />
        </Field>
        <Field label="Phone" required error={errors.phone}>
          <input
            className={`input ${errors.phone ? 'input-error' : ''}`}
            value={form.phone}
            onChange={update('phone')}
            placeholder="9876543210"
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
            placeholder="rajesh@example.com"
          />
        </Field>
        <Field label="ID proof number">
          <input className="input" value={form.id_proof_number} onChange={update('id_proof_number')} placeholder="AADHAR / PAN / etc." />
        </Field>
      </div>

      <Field label="Address">
        <textarea className="input" rows={2} value={form.address} onChange={update('address')} placeholder="Home town address" />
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
            placeholder="e.g. 1250"
          />
        </Field>
      </div>

      <div className="h-px bg-ink/10" />

      <FileUploadField
        label="Aadhaar card (self / co-occupant)"
        maxCount={MAX_AADHAAR_FILES}
        files={files.aadhaar}
        onChange={(list) => setFiles((f) => ({ ...f, aadhaar: list }))}
        hint="Upload up to 2 Aadhaar cards — one per resident sharing this room."
      />

      <FileUploadField
        label="Security money receipt"
        maxCount={MAX_SECURITY_RECEIPT_FILES}
        files={files.security_receipt}
        onChange={(list) => setFiles((f) => ({ ...f, security_receipt: list }))}
        hint="Upload the deposit receipt for this resident."
      />

      {submitError && <div className="text-sm text-rust">{submitError}</div>}

      <div className="flex justify-end gap-3 pt-2">
        <button type="button" onClick={onCancel} className="btn-ghost">Cancel</button>
        <button type="submit" disabled={submitting} className="btn-primary">
          {submitting ? 'Saving…' : currentTenant ? 'Replace resident' : 'Allocate room'}
        </button>
      </div>
    </form>
  );
}
