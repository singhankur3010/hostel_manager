import { DocumentAPI } from '../api/api';
import { formatBytes } from '../utils/validation';

const LABELS = {
  aadhaar: 'Aadhaar Card',
  security_receipt: 'Security Money Receipt'
};

export default function DocumentList({ documents }) {
  if (!documents || documents.length === 0) {
    return <p className="text-xs text-slate italic">No documents uploaded for this resident.</p>;
  }

  return (
    <div className="space-y-2">
      {documents.map((doc) => (
        <div key={doc.id} className="flex items-center justify-between bg-white border border-ink/10 rounded-md px-3 py-2 text-sm">
          <div className="min-w-0">
            <div className="text-ink truncate">{LABELS[doc.document_type] || doc.document_type}</div>
            <div className="text-xs text-slate/60 font-mono truncate">
              {doc.original_name} · {formatBytes(doc.size_bytes)}
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0 ml-3">
            <a href={DocumentAPI.viewUrl(doc.id)} target="_blank" rel="noreferrer" className="text-xs text-brass hover:underline">
              View
            </a>
            <a href={DocumentAPI.downloadUrl(doc.id)} className="text-xs text-slate hover:text-ink hover:underline">
              Download
            </a>
          </div>
        </div>
      ))}
    </div>
  );
}
