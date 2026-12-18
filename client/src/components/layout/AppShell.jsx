import { Camera, LockKeyhole } from 'lucide-react';

export default function AppShell({ children }) {
  return (
    <div className="min-h-screen bg-page text-ink">
      <div className="mx-auto flex min-h-screen max-w-7xl flex-col px-5 sm:px-8">
        <header className="flex items-center justify-between border-b border-line py-5">
          <a
            className="inline-flex items-center gap-3 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-600"
            href="/"
            aria-label="DatePe home"
          >
            <span className="grid size-10 place-items-center rounded-xl bg-brand-600 text-white shadow-sm">
              <Camera size={20} strokeWidth={2.2} aria-hidden="true" />
            </span>
            <span className="text-lg font-bold tracking-tight">DatePe</span>
          </a>
          <div className="flex items-center gap-3 sm:gap-5">
            <span className="text-xs font-medium text-ink-soft sm:text-sm">
              <span className="sm:hidden">Photo Analyzer</span>
              <span className="hidden sm:inline">Profile Photo Analyzer</span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-2.5 py-2 text-xs font-semibold text-ink-soft sm:px-3 sm:text-sm">
              <LockKeyhole size={15} className="text-brand-600" aria-hidden="true" />
              <span className="sm:hidden">Private</span>
              <span className="hidden sm:inline">Private by design</span>
            </span>
          </div>
        </header>

        <main className="flex flex-1 items-center py-10 sm:py-14">{children}</main>

        <footer className="border-t border-line py-5 text-center text-xs text-ink-soft sm:text-left">
          Photo presentation feedback, built with care.
        </footer>
      </div>
    </div>
  );
}
