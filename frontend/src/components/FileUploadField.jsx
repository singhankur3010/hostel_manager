import { useRef, useState } from 'react';
import { validateFile, formatBytes } from '../utils/validation';
import { ALLOWED_DOC_EXTENSIONS, MAX_FILE_SIZE_MB } from '../utils/constants';

export default function FileUploadField({ label, maxCount, files, onChange, hint }) {
  const inputRef = useRef(null);
  const [error, setError] = useState('');

  const handleSelect = (e) => {
    const selected = Array.from(e.target.files || []);
    e.target.value = ''; // allow re-selecting the same file later
    if (selected.length === 0) return;

    if (files.length + selected.length > maxCount) {
      setError(`You can only attach ${maxCount} file${maxCount > 1 ? 's' : ''} here.`);
      return;
    }

    for (const file of selected) {
      const fileError = validateFile(file);
      if (fileError) {
        setError(fileError);
        return;
      }
    }

    setError('');
    onChange([...files, ...selected]);
  };

  const removeAt = (index) => {
    setError('');
    onChange(files.filter((_, i) => i !== index));
  };

  return (
    <div>
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wide text-slate">{label}</span>
        <span className="text-[11px] text-slate/60 font-mono">{files.length}/{maxCount}</span>
      </div>

      <div className="mt-1 space-y-2">
        {files.map((file, i) => (
          <div key={`${file.name}-${i}`} className="flex items-center justify-between bg-white border border-ink/10 rounded-md px-3 py-2 text-sm">
            <div className="truncate pr-2">
              <span className="text-ink">{file.name}</span>
              <span className="text-slate/60 ml-2 font-mono text-xs">{formatBytes(file.size)}</span>
            </div>
            <button type="button" onClick={() => removeAt(i)} className="text-rust text-xs hover:underline shrink-0">
              Remove
            </button>
          </div>
        ))}

        {files.length < maxCount && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="w-full border border-dashed border-ink/25 rounded-md px-3 py-3 text-sm text-slate hover:border-brass hover:text-ink transition-colors"
          >
            + Add file (PDF, JPG or PNG, up to {MAX_FILE_SIZE_MB}MB)
          </button>
        )}
        <input
          ref={inputRef}
          type="file"
          accept={ALLOWED_DOC_EXTENSIONS.join(',')}
          multiple={maxCount - files.length > 1}
          onChange={handleSelect}
          className="hidden"
        />
      </div>

      {hint && !error && <p className="text-xs text-slate/70 mt-1">{hint}</p>}
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}
