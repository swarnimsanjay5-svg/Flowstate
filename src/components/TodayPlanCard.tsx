import { Coffee, Play } from 'lucide-react';
import type {
  AnalyticsSummary,
  AppState,
  TodayPlanMinutes,
} from '../types/study';
import { buildTodayStudyPlan } from '../utils/analytics';

interface TodayPlanCardProps {
  state: AppState;
  stats: AnalyticsSummary;
  selectedMinutes: TodayPlanMinutes;
  onSelectMinutes: (minutes: TodayPlanMinutes) => void;
  onStartSprint: (subject: string, topic: string, minutes: number) => void;
}

const DURATION_OPTIONS: readonly TodayPlanMinutes[] = [45, 60, 90, 120];

export function TodayPlanCard({
  state,
  stats,
  selectedMinutes,
  onSelectMinutes,
  onStartSprint,
}: TodayPlanCardProps) {
  const blocks = buildTodayStudyPlan(state, stats, selectedMinutes);
  const studyBlocks = blocks.filter((b) => b.kind === 'study');
  const firstStudy = studyBlocks[0];

  return (
    <section
      aria-labelledby="today-plan-heading"
      data-testid="today-plan-card"
      className="flex flex-col gap-5 rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface)] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--fs-border)] pb-4">
        <div>
          <h2
            id="today-plan-heading"
            className="font-display text-lg font-semibold text-[var(--fs-text)]"
          >
            Today&apos;s Study Plan
          </h2>
          <p className="mt-0.5 text-sm text-[var(--fs-text-muted)]">
            Pick how much time you have today — auto-built from your neglected subjects, low confidence, and upcoming exams
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            role="group"
            aria-label="Available study time today"
            className="inline-flex rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface-subtle)] p-1"
          >
            {DURATION_OPTIONS.map((mins) => {
              const active = selectedMinutes === mins;
              return (
                <button
                  key={mins}
                  type="button"
                  onClick={() => onSelectMinutes(mins)}
                  className={`font-mono-tabular min-h-[34px] rounded-md px-3 text-xs font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[var(--fs-surface-raised)] text-[var(--fs-accent-text)]'
                      : 'text-[var(--fs-text-muted)] hover:text-[var(--fs-text)]'
                  }`}
                >
                  {mins}m
                </button>
              );
            })}
          </div>

          {firstStudy && (
            <button
              type="button"
              onClick={() =>
                onStartSprint(
                  firstStudy.subject,
                  firstStudy.topic,
                  firstStudy.minutes
                )
              }
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[var(--fs-accent)] px-4 text-xs font-semibold text-[var(--fs-accent-ink)] whitespace-nowrap transition-colors hover:bg-[var(--fs-accent-hover)]"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Start Sprint #1</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {blocks.map((block, index) => {
          if (block.kind === 'break') {
            return (
              <div
                key={block.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-dashed border-[var(--fs-border-strong)] bg-[var(--fs-surface-subtle)] px-4 py-3"
              >
                <div className="flex items-center gap-2.5">
                  <Coffee
                    className="h-4 w-4 shrink-0 text-[var(--fs-text-muted)]"
                    aria-hidden="true"
                  />
                  <div>
                    <div className="text-xs font-semibold text-[var(--fs-text)]">
                      {block.subject}
                    </div>
                    <div className="text-xs text-[var(--fs-text-muted)]">
                      {block.topic}
                    </div>
                  </div>
                </div>
                <span className="font-mono-tabular text-xs font-semibold text-[var(--fs-text-muted)]">
                  {block.minutes}m
                </span>
              </div>
            );
          }

          const sprintNumber =
            blocks.slice(0, index + 1).filter((b) => b.kind === 'study').length;

          return (
            <div
              key={block.id}
              className="flex flex-col justify-between gap-3 rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface-subtle)] p-4"
            >
              <div className="space-y-1">
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="font-medium text-[var(--fs-secondary)]">
                    Sprint {sprintNumber} · {block.subject}
                  </span>
                  <span className="font-mono-tabular font-semibold text-[var(--fs-accent-text)]">
                    {block.minutes}m
                  </span>
                </div>
                <div className="text-sm font-semibold text-[var(--fs-text)]">
                  {block.topic}
                </div>
                <div className="text-xs text-[var(--fs-text-muted)]">
                  {block.reason}
                </div>
              </div>

              <div className="pt-1">
                <button
                  type="button"
                  onClick={() =>
                    onStartSprint(block.subject, block.topic, block.minutes)
                  }
                  aria-label={`Start ${block.minutes}m sprint for ${block.subject} — ${block.topic}`}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-[var(--fs-border-strong)] bg-[var(--fs-surface)] px-3 text-xs font-semibold text-[var(--fs-text)] transition-colors hover:border-[var(--fs-accent)] hover:text-[var(--fs-accent-text)]"
                >
                  <Play className="h-3 w-3" aria-hidden="true" />
                  <span>Start {block.minutes}m</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
