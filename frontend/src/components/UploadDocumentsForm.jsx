import { useState } from 'react';
import FileUploadField from './FileUploadField';
import { MAX_AADHAAR_FILES, MAX_SECURITY_RECEIPT_FILES } from '../utils/constants';

// Attach more ID documents to an existing resident, within the same limits as
// the allocation form (2 Aadhaar cards, 1 security receipt in total).
export default function UploadDocumentsForm({ tenant, onSubmit, onCancel }) {
  const docs = tenant.documents || [];
  const aadhaarLeft = MAX_AADHAAR_FILES - docs.filter((d) => d.document_type === 'aadhaar').length;
  const receiptLeft = MAX_SECURITY_RECEIPT_FILES - docs.filter((d) => d.document_type === 'security_receipt').length;

  const [files, setFiles] = useState({ aadhaar: [], security_receipt: [] });
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const nothingLeft = aadhaarLeft <= 0 && receiptLeft <= 0;
  const nothingChosen = files.aadhaar.length + files.security_receipt.length === 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (nothingChosen) {
      setSubmitError('Choose at least one file to upload.');
      return;
    }
    setSubmitting(true);
    setSubmitError('');
    try {
      await onSubmit(files);
    } catch (err) {
      setSubmitError(err?.response?.data?.message || 'Upload failed. Please try again.');
      setSubmitting(false);
    }
  };

  if (nothingLeft) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-slate">
          {tenant.name} already has the maximum documents on file ({MAX_AADHAAR_FILES} Aadhaar cards and a security receipt).
        </p>
        <div className="flex justify-end">
          <button onClick={onCancel} className="btn-ghost">Close</button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {aadhaarLeft > 0 && (
        <FileUploadField
          label="Aadhaar card"
          maxCount={aadhaarLeft}
          files={files.aadhaar}
          onChange={(list) => setFiles((f) => ({ ...f, aadhaar: list }))}
          hint={`You can add ${aadhaarLeft} more Aadhaar card${aadhaarLeft > 1 ? 's' : ''}.`}
        />
      )}
      {receiptLeft > 0 && (
        <FileUploadField
          label="Security money receipt"
          maxCount={receiptLeft}
          files={files.security_receipt}
          onChange={(list) => setFiles((f) => ({ ...f, security_receipt: list }))}
        />
      )}

      {submitError && <div className="text-sm text-rust">{submitError}</div>}

      <div className="flex justify-end gap-3 pt-2">
        <button type="button" onClick={onCancel} className="btn-ghost">Cancel</button>
        <button type="submit" disabled={submitting} className="btn-primary">
          {submitting ? 'Uploading…' : 'Upload'}
        </button>
      </div>
    </form>
  );
}
