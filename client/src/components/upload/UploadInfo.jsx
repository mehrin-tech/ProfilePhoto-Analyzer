import { Check, FileImage, Files, HardDrive } from 'lucide-react';

const requirements = [
  { icon: FileImage, label: 'JPG, JPEG, PNG, or WebP' },
  { icon: HardDrive, label: 'Maximum file size: 5 MB' },
  { icon: Files, label: 'Upload one photo at a time' },
];

export default function UploadInfo() {
  return (
    <section className="rounded-3xl border border-line bg-white p-6 shadow-sm sm:p-7">
      <h2 className="text-base font-bold text-ink">Photo requirements</h2>
      <p className="mt-2 text-sm leading-6 text-ink-soft">
        A few quick checks help your photo preview correctly.
      </p>
      <ul className="mt-5 space-y-4">
        {requirements.map(({ icon: Icon, label }) => (
          <li className="flex items-center gap-3" key={label}>
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600">
              <Icon size={16} aria-hidden="true" />
            </span>
            <span className="flex-1 text-sm text-ink-soft">{label}</span>
            <Check size={15} className="shrink-0 text-brand-600" aria-hidden="true" />
          </li>
        ))}
      </ul>
    </section>
  );
}
