import { LoaderCircle, ShieldCheck } from 'lucide-react';
import AnalysisStatus from './AnalysisStatus.jsx';

export default function AnalysisLoader() {
  return (
    <section
      className="mx-auto w-full max-w-2xl rounded-3xl border border-line bg-white px-6 py-12 text-center shadow-card sm:px-12 sm:py-16"
      aria-busy="true"
    >
      <div className="mx-auto grid size-20 place-items-center rounded-3xl bg-lavender text-brand-600">
        <LoaderCircle className="animate-spin" size={38} strokeWidth={1.7} aria-hidden="true" />
      </div>
      <h1 className="mt-7 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
        Analyzing your photo...
      </h1>
      <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-ink-soft sm:text-base">
        We’re reviewing the visible presentation of your photo. This may take a
        little while.
      </p>
      <AnalysisStatus />
      <p className="mx-auto mt-8 flex max-w-md items-center justify-center gap-2 border-t border-line pt-5 text-xs leading-5 text-ink-soft">
        <ShieldCheck className="shrink-0 text-brand-600" size={16} aria-hidden="true" />
        Status messages are general indicators, not a live view of model progress.
      </p>
    </section>
  );
}
