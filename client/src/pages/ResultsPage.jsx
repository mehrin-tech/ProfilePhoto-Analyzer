import {
  ArrowLeft,
  CheckCircle2,
  CircleAlert,
  Image as ImageIcon,
  Lightbulb,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useSelector } from 'react-redux';
import Button from '../components/ui/Button.jsx';

const CATEGORIES = [
  { key: 'faceVisibility', label: 'Face Visibility' },
  { key: 'lighting', label: 'Lighting' },
  { key: 'imageQuality', label: 'Image Quality' },
  { key: 'expressionAndEyeVisibility', label: 'Expression and Eye Visibility' },
  { key: 'backgroundAndComposition', label: 'Background and Composition' },
];

const SAFETY_LABELS = {
  explicit_sexual_content: 'Explicit sexual content',
  graphic_violence: 'Graphic violence',
  hateful_or_harassing_content: 'Hateful or harassing content',
};

const SAFETY_STATUS_LABELS = {
  none: 'No flags returned',
  review_required: 'Review required',
  blocked: 'Blocked',
};

function CategoryCard({ label, category }) {
  const score = category.score;
  const insufficient = category.status === 'insufficient_evidence' || score === null;
  const statusLabel = insufficient
    ? 'Insufficient evidence'
    : category.status === 'assessed_with_low_confidence'
      ? 'Neutral score applied'
      : category.uncertain
        ? 'Assessed with uncertainty'
        : 'Assessed';

  return (
    <article className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="font-bold text-ink">{label}</h3>
          <p className="mt-1 text-xs font-medium text-ink-soft">{statusLabel}</p>
        </div>
        <p className="shrink-0 text-lg font-bold tabular-nums text-ink">
          {score === null ? '—' : score}
          <span className="ml-1 text-sm font-medium text-ink-soft">/ 2</span>
        </p>
      </div>

      <div
        className="mt-4 h-2 overflow-hidden rounded-full bg-lavender"
        role={insufficient ? undefined : 'progressbar'}
        aria-label={`${label} score`}
        aria-valuemin={insufficient ? undefined : 0}
        aria-valuemax={insufficient ? undefined : 2}
        aria-valuenow={insufficient ? undefined : score}
        aria-valuetext={insufficient ? 'Insufficient evidence' : `${score} out of 2`}
      >
        <div
          className="h-full rounded-full bg-brand-600 transition-[width]"
          style={{ width: insufficient ? '0%' : `${(score / 2) * 100}%` }}
        />
      </div>

      <div className="mt-5 space-y-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">
            Observation
          </p>
          <p className="mt-1 text-sm leading-6 text-ink">{category.observation}</p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">
            Reason
          </p>
          <p className="mt-1 text-sm leading-6 text-ink-soft">{category.explanation}</p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-line pt-4">
        <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold capitalize text-brand-700">
          {category.confidence} confidence
        </span>
        {category.uncertain && (
          <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
            Uncertain
          </span>
        )}
      </div>
    </article>
  );
}

function FeedbackSection({ title, icon: Icon, entries, emptyMessage, kind }) {
  return (
    <section className="rounded-3xl border border-line bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-xl bg-brand-50 text-brand-700">
          <Icon size={19} aria-hidden="true" />
        </span>
        <h2 className="text-lg font-bold text-ink">{title}</h2>
      </div>
      {entries.length === 0 ? (
        <p className="mt-5 text-sm leading-6 text-ink-soft">{emptyMessage}</p>
      ) : (
        <ul className="mt-5 space-y-4">
          {entries.map((entry, index) => (
            <li
              className="border-t border-line pt-4 first:border-0 first:pt-0"
              key={`${entry.category}-${index}`}
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-sm font-semibold text-ink">{entry.category}</h3>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
                    kind === 'strength'
                      ? 'bg-emerald-50 text-emerald-800'
                      : 'bg-amber-50 text-amber-800'
                  }`}
                >
                  {entry.score} / 2
                </span>
              </div>
              <p className="mt-2 text-sm leading-6 text-ink-soft">{entry.reason}</p>
              <p className="mt-2 text-xs capitalize text-ink-soft">
                {entry.confidence} confidence
                {entry.uncertain ? ' · uncertain' : ''}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function ResultsUnavailable({ onStartOver }) {
  return (
    <section className="mx-auto w-full max-w-2xl rounded-3xl border border-line bg-white px-6 py-12 text-center shadow-card sm:px-12 sm:py-16">
      <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-lavender text-brand-700">
        <CircleAlert size={32} aria-hidden="true" />
      </span>
      <h1 className="mt-6 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
        Results aren’t available
      </h1>
      <p className="mt-3 text-sm leading-6 text-ink-soft sm:text-base">
        Analysis results are held in the current page session. They aren’t
        persisted, so refreshing can clear them. Upload your photo again to run
        a new analysis.
      </p>
      <Button
        className="mt-7"
        icon={<ArrowLeft size={17} aria-hidden="true" />}
        onClick={onStartOver}
        variant="secondary"
      >
        Back to Upload
      </Button>
    </section>
  );
}

export default function ResultsPage({ onStartOver }) {
  const result = useSelector((state) => state.analysis.result);
  const selectedFile = useSelector((state) => state.analysis.selectedFile);
  const previewUrl = useSelector((state) => state.analysis.previewUrl);

  if (!result?.success || !result.data) {
    return <ResultsUnavailable onStartOver={onStartOver} />;
  }

  const { data } = result;
  const completeness = data.scoreCompleteness;
  const isProvisional =
    completeness.provisional || completeness.status === 'provisional';

  return (
    <div className="mx-auto w-full max-w-6xl">
      <header className="mb-7 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-600">
            DatePe · Photo report
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            Your analysis results
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-ink-soft sm:text-base">
            Feedback focuses only on observable photo presentation qualities.
          </p>
        </div>
        <Button
          className="w-full sm:w-auto"
          icon={<ArrowLeft size={17} aria-hidden="true" />}
          onClick={onStartOver}
          variant="secondary"
        >
          Analyze Another Photo
        </Button>
      </header>

      {isProvisional && (
        <section
          className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:p-5"
          aria-label="Provisional analysis notice"
        >
          <CircleAlert className="mt-0.5 shrink-0 text-amber-800" size={19} aria-hidden="true" />
          <div>
            <h2 className="text-sm font-bold text-amber-950">
              Provisional or incomplete analysis
            </h2>
            <p className="mt-1 text-sm leading-6 text-amber-900">
              {completeness.explanation}
            </p>
            <p className="mt-1 text-xs font-medium text-amber-900">
              {data.assessedCategories} of {completeness.total} categories assessed
            </p>
          </div>
        </section>
      )}

      <section className="grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(260px,0.7fr)]">
        <article className="rounded-3xl bg-gradient-to-br from-brand-700 to-brand-600 p-6 text-white shadow-card sm:p-8">
          <p className="text-sm font-semibold text-white/85">
            Overall photo presentation score
          </p>
          <div className="mt-4 flex items-baseline gap-2" aria-label="Overall score out of 10">
            <span className="text-5xl font-bold tracking-tight tabular-nums sm:text-6xl">
              {data.overallScore === null ? '—' : data.overallScore}
            </span>
            <span className="text-lg font-medium text-white/80">/ 10</span>
          </div>
          <p className="mt-3 text-sm leading-6 text-white/85">
            {data.overallScore === null
              ? 'A total score was not returned because there was not enough assessable evidence.'
              : 'This score is calculated by the backend from the assessed photo-presentation categories.'}
          </p>
          <div className="mt-7 border-t border-white/20 pt-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-white/75">
              Presentation verdict
            </p>
            <p className="mt-2 text-2xl font-bold">{data.verdict.label}</p>
            <p className="mt-2 text-sm leading-6 text-white/85">
              {data.verdict.description}
            </p>
          </div>
          <p className="mt-6 text-xs leading-5 text-white/75">
            {completeness.methodologyNotice}
          </p>
        </article>

        <aside className="rounded-3xl border border-line bg-white p-4 shadow-sm sm:p-5">
          <h2 className="px-1 text-sm font-bold text-ink">Photo reviewed</h2>
          <div className="mt-3 grid min-h-64 place-items-center overflow-hidden rounded-2xl bg-brand-50 p-3 sm:min-h-80">
            {previewUrl ? (
              <img
                className="max-h-[26rem] max-w-full rounded-xl object-contain"
                src={previewUrl}
                alt="The photo used for this analysis"
              />
            ) : (
              <div className="px-5 text-center text-sm text-ink-soft">
                <ImageIcon className="mx-auto mb-2 text-brand-600" size={26} aria-hidden="true" />
                Photo preview is unavailable in this session.
              </div>
            )}
          </div>
          {selectedFile && (
            <p className="mt-3 truncate px-1 text-xs text-ink-soft" title={selectedFile.name}>
              {selectedFile.name}
            </p>
          )}
        </aside>
      </section>

      <section className="mt-9" aria-labelledby="category-breakdown-heading">
        <div className="mb-4">
          <h2
            className="text-xl font-bold tracking-tight text-ink"
            id="category-breakdown-heading"
          >
            Category breakdown
          </h2>
          <p className="mt-1 text-sm text-ink-soft">
            Scores and explanations are shown as returned by the analysis service.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {CATEGORIES.map(({ key, label }) => (
            <CategoryCard
              category={data.categoryBreakdown[key]}
              key={key}
              label={label}
            />
          ))}
        </div>
      </section>

      <section className="mt-9 grid gap-5 md:grid-cols-2">
        <FeedbackSection
          title="What works well"
          icon={CheckCircle2}
          entries={data.strengths}
          emptyMessage="No strengths were returned for this analysis."
          kind="strength"
        />
        <FeedbackSection
          title="What could improve"
          icon={CircleAlert}
          entries={data.improvementAreas}
          emptyMessage="No improvement areas were returned for this analysis."
          kind="improvement"
        />
      </section>

      <section className="mt-5 rounded-3xl border border-line bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-brand-50 text-brand-700">
            <Lightbulb size={19} aria-hidden="true" />
          </span>
          <h2 className="text-lg font-bold text-ink">Actionable suggestions</h2>
        </div>
        {data.suggestions.length > 0 ? (
          <ul className="mt-5 grid gap-3 sm:grid-cols-2">
            {data.suggestions.map((item, index) => (
              <li
                className="rounded-xl bg-brand-50 px-4 py-3"
                key={`${item.category}-${index}`}
              >
                <p className="text-xs font-semibold text-brand-700">{item.category}</p>
                <p className="mt-1 text-sm leading-6 text-ink">{item.suggestion}</p>
                <p className="mt-1 text-xs capitalize text-ink-soft">
                  {item.confidence} confidence
                  {item.uncertain ? ' · uncertain' : ''}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-5 text-sm leading-6 text-ink-soft">
            No specific suggestions were returned for this photo.
          </p>
        )}
      </section>

      <section className="mt-5 grid gap-5 md:grid-cols-2">
        <article className="rounded-3xl border border-line bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-lavender text-brand-700">
              {data.safetyStatus === 'none' ? (
                <ShieldCheck size={19} aria-hidden="true" />
              ) : (
                <ShieldAlert size={19} aria-hidden="true" />
              )}
            </span>
            <div>
              <h2 className="font-bold text-ink">Safety and moderation</h2>
              <p className="text-xs text-ink-soft">
                Separate from the photo-presentation score
              </p>
            </div>
          </div>
          <p className="mt-4 text-sm font-semibold text-ink">
            {SAFETY_STATUS_LABELS[data.safetyStatus]}
          </p>
          {data.safetyFlags.length > 0 ? (
            <ul className="mt-3 space-y-3">
              {data.safetyFlags.map((flag, index) => (
                <li className="border-t border-line pt-3" key={`${flag.category}-${index}`}>
                  <p className="text-sm font-semibold text-ink">
                    {SAFETY_LABELS[flag.category] ?? flag.category}
                  </p>
                  <p className="mt-1 text-sm leading-6 text-ink-soft">{flag.description}</p>
                  <p className="mt-1 text-xs capitalize text-ink-soft">{flag.status}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm leading-6 text-ink-soft">
              No safety flags were returned.
            </p>
          )}
        </article>

        <article className="rounded-3xl border border-line bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-brand-50 text-brand-700">
              <CircleAlert size={19} aria-hidden="true" />
            </span>
            <h2 className="font-bold text-ink">Limitations</h2>
          </div>
          {data.limitations.length > 0 ? (
            <ul className="mt-4 space-y-3">
              {data.limitations.map((limitation, index) => (
                <li
                  className="border-t border-line pt-3 text-sm leading-6 text-ink-soft first:border-0 first:pt-0"
                  key={`${limitation}-${index}`}
                >
                  {limitation}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm leading-6 text-ink-soft">
              No additional limitations were returned.
            </p>
          )}
        </article>
      </section>

      <div className="mt-8 flex justify-center">
        <Button
          className="w-full sm:w-auto"
          onClick={onStartOver}
          variant="secondary"
        >
          Analyze Another Photo
        </Button>
      </div>
    </div>
  );
}
