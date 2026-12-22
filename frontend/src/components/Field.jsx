export default function Field({ label, required, error, hint, children }) {
  return (
    <label className="block">
      <span className="text-xs font-medium uppercase tracking-wide text-slate">
        {label} {required && <span className="text-rust">*</span>}
      </span>
      <div className="mt-1">{children}</div>
      {hint && !error && <p className="text-xs text-slate/70 mt-1">{hint}</p>}
      {error && <p className="field-error">{error}</p>}
    </label>
  );
}
