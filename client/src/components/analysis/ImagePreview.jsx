import { useState } from 'react';
import { Image, RefreshCw, Trash2 } from 'lucide-react';
import Button from '../ui/Button.jsx';

const MEGABYTE = 1024 * 1024;

function formatFileSize(bytes) {
  if (bytes >= MEGABYTE) {
    return `${(bytes / MEGABYTE).toFixed(2)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export default function ImagePreview({
  file,
  previewUrl,
  onChange,
  onPreviewError,
  onRemove,
}) {
  const [failedPreviewUrl, setFailedPreviewUrl] = useState(null);
  const previewFailed = failedPreviewUrl === previewUrl;

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-white">
      <div className="grid min-h-64 place-items-center bg-brand-50 p-4 sm:min-h-80">
        {previewFailed ? (
          <p className="max-w-sm text-center text-sm leading-6 text-red-700">
            Image preview unavailable.
          </p>
        ) : (
          <img
            className="max-h-80 max-w-full rounded-xl object-contain shadow-sm"
            src={previewUrl}
            alt={`Preview of ${file.name}`}
            onError={() => {
              setFailedPreviewUrl(previewUrl);
              onPreviewError();
            }}
          />
        )}
      </div>
      <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-lavender text-brand-700">
            <Image size={19} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-ink" title={file.name}>
              {file.name}
            </p>
            <p className="mt-0.5 text-xs text-ink-soft">{formatFileSize(file.size)}</p>
          </div>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button
            className="flex-1 px-3 sm:flex-none"
            icon={<RefreshCw size={15} aria-hidden="true" />}
            onClick={onChange}
            variant="secondary"
          >
            Change
          </Button>
          <Button
            aria-label="Remove selected photo"
            className="px-3"
            icon={<Trash2 size={16} aria-hidden="true" />}
            onClick={onRemove}
            variant="subtle"
          >
            <span className="hidden sm:inline">Remove</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
