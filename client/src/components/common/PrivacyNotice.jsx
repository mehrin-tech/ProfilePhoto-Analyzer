import { LockKeyhole } from 'lucide-react';

export default function PrivacyNotice() {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-line bg-white p-5">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-lavender text-brand-700">
        <LockKeyhole size={17} aria-hidden="true" />
      </span>
      <p className="text-sm leading-6 text-ink-soft">
        Your photo is processed securely and is not stored permanently by this application.
      </p>
    </div>
  );
}
