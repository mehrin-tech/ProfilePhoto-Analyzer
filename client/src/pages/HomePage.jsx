import { useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { ArrowRight, ShieldCheck, Sparkles } from 'lucide-react';
import {
  analyzeProfilePhoto,
  resetAnalysis,
  setPreviewUrl,
  setSelectedFile,
} from '../app/features/analysis/analysisSlice.js';
import ImagePreview from '../components/analysis/ImagePreview.jsx';
import PrivacyNotice from '../components/common/PrivacyNotice.jsx';
import Button from '../components/ui/Button.jsx';
import UploadDropzone from '../components/upload/UploadDropzone.jsx';
import UploadInfo from '../components/upload/UploadInfo.jsx';
import { IMAGE_ACCEPT_ATTRIBUTE, validateImageFiles } from '../utils/fileValidation.js';

export default function HomePage() {
  const dispatch = useDispatch();
  const status = useSelector((state) => state.analysis.status);
  const analysisError = useSelector((state) => state.analysis.error);
  const selectedFile = useSelector((state) => state.analysis.selectedFile);
  const previewUrl = useSelector((state) => state.analysis.previewUrl);
  const { result, error } =
  useSelector((state) => state.analysis);
  const fileInputRef = useRef(null);
  const [uploadError, setUploadError] = useState('');
  const [previewError, setPreviewError] = useState('');

  function handleFilesSelected(files) {
    const validation = validateImageFiles(files);
    if (!validation.valid) {
      setUploadError(validation.error);
      toast.error(validation.error);
      return;
    }

    const nextPreviewUrl = URL.createObjectURL(validation.file);
    dispatch(resetAnalysis());
    dispatch(setSelectedFile(validation.file));
    dispatch(setPreviewUrl(nextPreviewUrl));
    setUploadError('');
    setPreviewError('');
  }

  function handleRemoveImage() {
    dispatch(resetAnalysis());
    setUploadError('');
    setPreviewError('');
  }

  function handleAnalyzeClick() {
    if (selectedFile && previewUrl && status !== 'analyzing') {
      dispatch(analyzeProfilePhoto(selectedFile));
    }
  }

  const handleReset=()  =>{
    dispatch(resetAnalysis());
    setUploadError('');
    setPreviewError('');
  }

  return (
    <div className="mx-auto w-full max-w-6xl">
      <section className="mb-9 grid gap-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div>
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-brand-100 bg-white/80 px-3.5 py-2 text-sm font-semibold text-brand-700 shadow-sm">
            <Sparkles size={16} aria-hidden="true" />
            A thoughtful first impression starts here 
          </div>
          <h1 className="max-w-3xl text-3xl font-bold leading-tight tracking-tight text-ink sm:text-4xl lg:text-5xl">
            Find the Right Photo for Your Dating Profile
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-ink-soft sm:text-lg">
            Get practical feedback on photo presentation—like lighting, image
            clarity, and composition—so you can choose a picture with confidence.
          </p>
        </div>
        <div className="hidden items-center gap-2 pb-1 text-sm font-medium text-ink-soft lg:flex">
          <ShieldCheck size={18} className="text-brand-600" aria-hidden="true" />
          Presentation-focused feedback
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.65fr)_minmax(260px,0.75fr)]">
        <section className="rounded-3xl border border-line bg-white p-5 shadow-card sm:p-8">
          <div className="mb-6">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-600">
              Step 1 
            </p>
            <h2 className="mt-2 text-xl font-bold tracking-tight text-ink sm:text-2xl">
              Upload your photo
            </h2>
            <p className="mt-2 text-sm leading-6 text-ink-soft">
              Choose a clear photo you might use on your dating profile.
            </p>
           
          </div>


          <input
            ref={fileInputRef}
            className="sr-only"
            type="file"
            accept={IMAGE_ACCEPT_ATTRIBUTE}
            aria-label="Choose a photo"
            tabIndex={-1}
            onChange={(event) => {
              handleFilesSelected(event.currentTarget.files);
              event.currentTarget.value = '';
            }}
          />
       <button
  type="button" className="mt-4 rounded-lg bg-red-500 px-4 py-2 text-white hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-red-400 focus:ring-offset-2"
  onClick={handleReset}
  disabled={!selectedFile || status === 'analyzing'}
>
  Reset
</button>

          {selectedFile && previewUrl ? (
            <ImagePreview
              file={selectedFile}
              previewUrl={previewUrl}
              onChange={() => fileInputRef.current?.click()}
              onPreviewError={() =>
                setPreviewError(
                  'This file could not be displayed as an image. Choose a valid image file.',
                )
              }
              onRemove={handleRemoveImage}
            />
          ) : (
            <UploadDropzone
              error={uploadError}
              onBrowse={() => fileInputRef.current?.click()}
              onFilesSelected={handleFilesSelected}
            />
          )}

          {status === 'failed' && analysisError && (
            <div
              className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3"
              role="alert"
            >
              <p className="text-sm font-semibold text-red-800">
                We couldn’t analyze your photo.
              </p>
              <p className="mt-1 text-sm leading-5 text-red-700">{analysisError}</p>
              <p className="mt-1 text-xs text-red-700">
                Your selected photo is still here. You can retry when ready.
              </p>
            </div>
          )}

          {uploadError && selectedFile && (
            <p
              className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              role="alert"
            >
              {uploadError}
            </p>
          )}

          {previewError && (
            <p
              className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              role="alert"
            >
              {previewError}
            </p>
          )}

          <div className="mt-6 flex flex-col gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs leading-5 text-ink-soft">
              {selectedFile
                ? previewError
                  ? 'Choose a different image before starting the analysis.'
                  : 'Your photo is ready for review.'
                : 'Select one photo to enable analysis.'}
            </p>
            <Button
              className="w-full sm:w-auto"
              disabled={
                !selectedFile || !previewUrl || Boolean(previewError) || status === 'analyzing'
              }
              icon={<ArrowRight size={17} aria-hidden="true" />}
              onClick={handleAnalyzeClick}
             
            >
              
              {status === 'failed' ? 'Retry Analysis' : 'Analyze Photo'}
            </Button>
          </div>
        </section>

        <aside className="flex flex-col gap-5">
          <UploadInfo />
          <PrivacyNotice />
          <div className="rounded-2xl border border-brand-100 bg-brand-50 p-5">
            <div className="flex items-start gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white text-brand-600 shadow-sm">
                <ShieldCheck size={18} aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-bold text-ink">Photo-only feedback</h2>
                <p className="mt-1.5 text-xs leading-5 text-ink-soft">
                  The review focuses on visible photo qualities, never personal
                  traits or identity.
                </p>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
