import { useState } from 'react';
import { ImagePlus, Upload } from 'lucide-react';
import Button from '../ui/Button.jsx';

export default function UploadDropzone({ error, onBrowse, onFilesSelected }) {
  const [isDragging, setIsDragging] = useState(false);

  function handleDrop(event) {
    event.preventDefault();
    setIsDragging(false);
    onFilesSelected(event.dataTransfer.files);
  }

  return (
    <div
      className={`rounded-2xl border-2 border-dashed px-5 py-10 text-center transition-colors sm:px-8 sm:py-14 ${
        error
          ? 'border-red-300 bg-red-50/60'
          : isDragging
            ? 'border-brand-600 bg-brand-50'
            : 'border-brand-300 bg-brand-50/50 hover:border-brand-600 hover:bg-brand-50'
      }`}
      onDragEnter={(event) => {
        event.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setIsDragging(false);
        }
      }}
      onDragOver={(event) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = 'copy';
        setIsDragging(true);
      }}
      onDrop={handleDrop}
      role="group"
      aria-label="Photo upload area"
    >
      <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-white text-brand-600 shadow-sm">
        <ImagePlus size={27} strokeWidth={1.8} aria-hidden="true" />
      </span>
      <h3 className="mt-5 text-base font-bold text-ink sm:text-lg">
        Drag and drop your photo here
      </h3>
      <p className="mt-2 text-sm text-ink-soft">or browse files from your device</p>
      <Button
        className="mt-5"
        icon={<Upload size={16} aria-hidden="true" />}
        onClick={onBrowse}
        variant="secondary"
      >
        Browse Photo
      </Button>
      <p className="mt-5 text-xs leading-5 text-ink-soft">
        JPG, JPEG, PNG, or WebP · Up to 5 MB · One photo
      </p>
      {error && (
        <p className="mt-4 text-sm font-medium text-red-700" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
