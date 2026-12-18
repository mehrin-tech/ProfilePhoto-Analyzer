import { useEffect, useState } from 'react';

const MESSAGES = [
  'Checking image quality',
  'Evaluating lighting and composition',
  'Preparing your personalized feedback',
];

export default function AnalysisStatus() {
  const [messageIndex, setMessageIndex] = useState(0);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setMessageIndex((currentIndex) => (currentIndex + 1) % MESSAGES.length);
    }, 2800);

    return () => window.clearInterval(intervalId);
  }, []);

  return (
    <div
      className="mt-5 flex min-h-7 items-center justify-center gap-2 text-sm font-medium text-brand-700"
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      <span className="size-1.5 rounded-full bg-brand-600" aria-hidden="true" />
      <span>{MESSAGES[messageIndex]}</span>
    </div>
  );
}
