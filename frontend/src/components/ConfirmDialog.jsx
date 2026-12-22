import Modal from './Modal';

// In-app replacement for window.confirm(). Shows a message with Cancel / confirm
// buttons; an optional error is shown inside the dialog if the action fails.
export default function ConfirmDialog({
  title = 'Please confirm',
  message,
  confirmLabel = 'Confirm',
  danger = false,
  busy = false,
  error = '',
  onConfirm,
  onCancel
}) {
  return (
    <Modal title={title} onClose={() => !busy && onCancel()}>
      <div className="space-y-4">
        <p className="text-sm text-ink">{message}</p>
        {error && <div className="bg-rust-light text-rust rounded-md px-3 py-2 text-sm">{error}</div>}
        <div className="flex justify-end gap-2">
          <button onClick={onCancel} disabled={busy} className="btn-ghost">Cancel</button>
          <button onClick={onConfirm} disabled={busy} className={danger ? 'btn-danger' : 'btn-primary'}>
            {busy ? 'Please wait…' : confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}
