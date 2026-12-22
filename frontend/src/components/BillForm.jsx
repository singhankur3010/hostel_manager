import { useState } from 'react';
import Field from './Field';
import { isValidDate } from '../utils/validation';

const today = () => new Date().toISOString().slice(0, 10);

export default function BillForm({ lastReading, ratePerUnit, onSubmit, onCancel }) {
  const [readingDate, setReadingDate] = useState(today());
  const [currentReading, setCurrentReading] = useState('');
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const preview =
    currentReading !== '' && !isNaN(currentReading) && Number(currentReading) >= lastReading
      ? {
          units: +(Number(currentReading) - lastReading).toFixed(2),
          amount: +((Number(currentReading) - lastReading) * ratePerUnit).toFixed(2)
        }
      : null;

  const validate = () => {
    const fieldErrors = {};
    const dateError = isValidDate(readingDate);
    if (dateError) fieldErrors.reading_date = dateError;

    if (currentReading === '' || isNaN(currentReading)) {
      fieldErrors.current_reading = 'Enter the current meter reading.';
    } else if (Number(currentReading) < lastReading) {
      fieldErrors.current_reading = `Current reading can't be less than the previous reading (${lastReading}).`;
    }
    return fieldErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');

    const fieldErrors = validate();
    if (Object.keys(fieldErrors).length > 0) {
      setErrors(fieldErrors);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({ reading_date: readingDate, current_reading: Number(currentReading) });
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
      <div className="grid grid-cols-2 gap-4 text-sm">
        <div className="rounded-md bg-white border border-ink/10 px-3 py-2">
          <div className="text-xs uppercase tracking-wide text-slate">Previous reading</div>
          <div className="font-mono text-lg text-ink">{lastReading}</div>
        </div>
        <div className="rounded-md bg-white border border-ink/10 px-3 py-2">
          <div className="text-xs uppercase tracking-wide text-slate">Rate / unit</div>
          <div className="font-mono text-lg text-ink">₹{ratePerUnit}</div>
        </div>
      </div>

      <Field label="Reading date" required error={errors.reading_date}>
        <input
          type="date"
          className={`input ${errors.reading_date ? 'input-error' : ''}`}
          value={readingDate}
          onChange={(e) => {
            setReadingDate(e.target.value);
            setErrors((prev) => ({ ...prev, reading_date: undefined }));
          }}
        />
      </Field>

      <Field label="Current meter reading" required error={errors.current_reading}>
        <input
          type="number"
          step="0.01"
          className={`input font-mono ${errors.current_reading ? 'input-error' : ''}`}
          value={currentReading}
          onChange={(e) => {
            setCurrentReading(e.target.value);
            setErrors((prev) => ({ ...prev, current_reading: undefined }));
          }}
          placeholder={`Must be ≥ ${lastReading}`}
        />
      </Field>

      {preview && (
        <div className="rounded-md bg-brass-light/60 border border-brass/30 px-4 py-3 flex items-center justify-between">
          <div>
            <div className="text-xs uppercase tracking-wide text-ink/60">Units consumed</div>
            <div className="font-mono text-xl text-ink">{preview.units}</div>
          </div>
          <div className="text-right">
            <div className="text-xs uppercase tracking-wide text-ink/60">Bill amount</div>
            <div className="font-mono text-xl font-semibold text-ink">₹{preview.amount}</div>
          </div>
        </div>
      )}

      {submitError && <div className="text-sm text-rust">{submitError}</div>}

      <div className="flex justify-end gap-3 pt-2">
        <button type="button" onClick={onCancel} className="btn-ghost">Cancel</button>
        <button type="submit" disabled={submitting} className="btn-accent">
          {submitting ? 'Calculating…' : 'Generate bill'}
        </button>
      </div>
    </form>
  );
}
