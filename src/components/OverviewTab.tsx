import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Flame,
  Info,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import type {
  AnalyticsSummary,
  AppState,
  TodayPlanMinutes,
} from '../types/study';
import { formatDisplayDate } from '../utils/dateUtils';
import { SubjectChart } from './SubjectChart';
import { TodayPlanCard } from './TodayPlanCard';

interface OverviewTabProps {
  state: AppState;
  stats: AnalyticsSummary;
  hasSessions: boolean;
  weeklyGoalHours: number;
  chartScope: 'week' | 'all';
  onChartScopeChange: (scope: 'week' | 'all') => void;
  todayPlanMinutes: TodayPlanMinutes;
  onTodayPlanMinutesChange: (minutes: TodayPlanMinutes) => void;
  onUpdateWeeklyGoal: (hours: number) => void;
  onQuickLog: () => void;
  onLoadDemo: () => void;
  onStartSprint: (subject: string, topic: string, minutes: number) => void;
}

const ALERT_STYLES = {
  warning: {
    icon: AlertTriangle,
    accent: 'text-[var(--fs-warning)]',
    border: 'border-amber-500/35 dark:border-amber-500/25',
  },
  critical: {
    icon: AlertTriangle,
    accent: 'text-[var(--fs-danger)]',
    border: 'border-rose-500/35 dark:border-rose-500/25',
  },
  positive: {
    icon: CheckCircle2,
    accent: 'text-[var(--fs-positive)]',
    border: 'border-emerald-500/35 dark:border-emerald-500/25',
  },
  info: {
    icon: Info,
    accent: 'text-[var(--fs-secondary)]',
    border: 'border-sky-500/35 dark:border-sky-500/25',
  },
};

const HEALTH_TEXT = {
  healthy: 'text-[var(--fs-positive)]',
  warning: 'text-[var(--fs-warning)]',
  critical: 'text-[var(--fs-danger)]',
};

function ConfidenceSparkline({ history }: { history: number[] }) {
  if (history.length < 2) return null;
  const width = 68;
  const height = 22;
  const pad = 3;
  const points = history
    .map((val, idx) => {
      const x = pad + (idx / (history.length - 1)) * (width - pad * 2);
      const y = height - pad - ((val - 1) / 4) * (height - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  const delta = history[history.length - 1] - history[0];
  const strokeColor =
    delta > 0
      ? 'var(--fs-positive)'
      : delta < 0
      ? 'var(--fs-danger)'
      : 'var(--fs-secondary)';

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
      className="shrink-0 overflow-visible"
    >
      <polyline
        fill="none"
        stroke={strokeColor}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
}

export function OverviewTab({
  state,
  stats,
  hasSessions,
  weeklyGoalHours,
  chartScope,
  onChartScopeChange,
  todayPlanMinutes,
  onTodayPlanMinutesChange,
  onUpdateWeeklyGoal,
  onQuickLog,
  onLoadDemo,
  onStartSprint,
}: OverviewTabProps) {
  return (
    <div className="flex flex-col gap-8">
      {/* First-Time Empty State Callout */}
      {!hasSessions && (
        <section className="flex flex-col items-start justify-between gap-5 rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface)] p-6 sm:flex-row sm:items-center sm:p-7">
          <div className="max-w-xl">
            <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--fs-text)]">
              Start your study log in 15 seconds
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[var(--fs-text-muted)]">
              Record a study session to unlock smart inactivity reminders, subject health
              tracking, and weekly goal pacing — or load a fictional 14-day student dataset
              to explore every feature immediately.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={onQuickLog}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[var(--fs-accent)] px-4 py-2 text-sm font-semibold text-[var(--fs-accent-ink)] transition-colors hover:bg-[var(--fs-accent-hover)]"
            >
              <span>Log First Session</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </motion.button>
            <button
              type="button"
              onClick={onLoadDemo}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[var(--fs-border-strong)] bg-[var(--fs-surface-raised)] px-4 py-2 text-sm font-medium text-[var(--fs-text)] transition-colors hover:border-[var(--fs-accent)]"
            >
              <Sparkles className="h-4 w-4 text-[var(--fs-accent-text)]" aria-hidden="true" />
              <span>Load Demo Data</span>
            </button>
          </div>
        </section>
      )}

      {/* KPI Summary Strip */}
      <section aria-label="Weekly key metrics" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col justify-between gap-2 rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface)] p-5 transition-colors hover:border-[var(--fs-border-strong)]">
          <span className="text-xs font-medium text-[var(--fs-text-muted)]">
            Last 7 days total
          </span>
          <div
            data-testid="kpi-week-hours"
            className="font-mono-tabular text-3xl font-bold tracking-tight text-[var(--fs-accent-text)]"
          >
            {stats.weekHours.toFixed(1)} h
          </div>
          <span className="text-xs text-[var(--fs-text-muted)]">
            {stats.weekSessions.length} session{stats.weekSessions.length === 1 ? '' : 's'} logged this week
          </span>
        </div>

        <div className="flex flex-col justify-between gap-2 rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface)] p-5 transition-colors hover:border-[var(--fs-border-strong)]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[var(--fs-text-muted)]">
              Weekly goal
            </span>
            <label className="flex items-center gap-1 text-xs text-[var(--fs-text-muted)]">
              <span className="sr-only">Weekly target hours</span>
              <input
                type="number"
                min={1}
                max={80}
                step={0.5}
                value={weeklyGoalHours}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (Number.isFinite(val) && val >= 1 && val <= 80) {
                    onUpdateWeeklyGoal(val);
                  }
                }}
                aria-label="Weekly study hours goal"
                className="font-mono-tabular w-16 rounded-md border border-[var(--fs-border-strong)] bg-[var(--fs-surface-subtle)] px-2 py-0.5 text-right text-xs text-[var(--fs-text)] focus:border-[var(--fs-accent)] focus:outline-none"
              />
              <span>h</span>
            </label>
          </div>
          <div
            data-testid="kpi-goal-pct"
            className="font-mono-tabular text-3xl font-bold tracking-tight text-[var(--fs-text)]"
          >
            {stats.goalPct}%
          </div>
          <div className="space-y-1.5">
            <div
              role="progressbar"
              aria-valuenow={stats.goalPct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Weekly study goal progress"
              className="h-2 w-full overflow-hidden rounded-full bg-[var(--fs-surface-raised)]"
            >
              <motion.div
                initial={false}
                animate={{ width: `${stats.goalPct}%` }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                className="h-full rounded-full bg-[var(--fs-accent)]"
              />
            </div>
            <span className="block text-xs text-[var(--fs-text-muted)] tabular-nums">
              {stats.weekHours.toFixed(1)}h of {stats.goalHours.toFixed(1)}h target
            </span>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-2 rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface)] p-5 transition-colors hover:border-[var(--fs-border-strong)]">
          <span className="text-xs font-medium text-[var(--fs-text-muted)]">
            Weakest subject
          </span>
          <div
            data-testid="kpi-weakest-subject"
            className="font-display truncate text-2xl font-bold tracking-tight text-[var(--fs-text)]"
          >
            {stats.weakestSubject ? stats.weakestSubject.subject : 'None yet'}
          </div>
          <span className="text-xs text-[var(--fs-text-muted)] tabular-nums">
            {stats.weakestSubject
              ? `Avg confidence ${stats.weakestSubject.avgConfidence.toFixed(1)}/5 · ${
                  stats.weakestSubject.daysSinceLast === 0
                    ? 'Studied today'
                    : `${stats.weakestSubject.daysSinceLast}d ago`
                }`
              : 'Lowest confidence appears here'}
          </span>
        </div>

        <div className="flex flex-col justify-between gap-2 rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface)] p-5 transition-colors hover:border-[var(--fs-border-strong)]">
          <span className="text-xs font-medium text-[var(--fs-text-muted)]">
            Study streak
          </span>
          <div className="flex items-baseline gap-2">
            <span
              data-testid="kpi-streak-value"
              className="font-mono-tabular text-3xl font-bold tracking-tight text-[var(--fs-secondary)]"
            >
              {stats.currentStreak}d
            </span>
            <Flame className="h-4 w-4 text-[var(--fs-secondary)]" aria-hidden="true" />
          </div>
          <span className="text-xs text-[var(--fs-text-muted)] tabular-nums">
            28-day consistency {stats.consistency28Pct}% · Best {stats.bestStreak}d
          </span>
        </div>
      </section>

      {/* Smart Alerts (F6) */}
      <section aria-labelledby="smart-alerts-heading" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="smart-alerts-heading"
            className="font-display text-lg font-semibold text-[var(--fs-text)]"
          >
            Smart Alerts
          </h2>
          <span className="text-xs text-[var(--fs-text-muted)] tabular-nums">
            {stats.wowInsight
              ? `Week-over-week: ${stats.wowInsight.pctDelta >= 0 ? '+' : ''}${stats.wowInsight.pctDelta}%`
              : 'Updates live as you log or edit sessions'}
          </span>
        </div>

        <div data-testid="smart-alerts-list" className="grid gap-3 md:grid-cols-2">
          {stats.alerts.map((alert) => {
            const style = ALERT_STYLES[alert.tone];
            const Icon = style.icon;
            return (
              <div
                key={alert.id}
                className={`flex items-start gap-3 rounded-xl border bg-[var(--fs-surface)] p-4 ${style.border}`}
              >
                <Icon
                  className={`mt-0.5 h-4 w-4 shrink-0 ${style.accent}`}
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2 text-xs">
                    <span className={`font-medium ${style.accent}`}>{alert.label}</span>
                  </div>
                  <p className="text-sm font-semibold leading-snug text-[var(--fs-text)]">
                    {alert.title}
                  </p>
                  <p className="text-xs text-[var(--fs-text-muted)]">{alert.meta}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Smart Today's Study Plan Auto-Builder */}
      <TodayPlanCard
        state={state}
        stats={stats}
        selectedMinutes={todayPlanMinutes}
        onSelectMinutes={onTodayPlanMinutesChange}
        onStartSprint={onStartSprint}
      />

      {/* Study Chart + 28-Day Consistency Heatmap */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <SubjectChart
            subjects={stats.subjectList}
            scope={chartScope}
            onScopeChange={onChartScopeChange}
          />
        </div>

        <div className="flex flex-col justify-between gap-5 rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface)] p-5 sm:p-6 lg:col-span-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold text-[var(--fs-text)]">
                28-Day Consistency
              </h2>
              <p className="mt-0.5 text-sm text-[var(--fs-text-muted)] tabular-nums">
                {stats.active28} of 28 active days ({stats.consistency28Pct}%)
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs text-[var(--fs-text-muted)]">
              <span>Less</span>
              <span className="h-3 w-3 rounded-[3px] border border-[var(--fs-border)] bg-[var(--fs-surface-subtle)]" />
              <span
                style={{ backgroundColor: 'var(--fs-heat-1)' }}
                className="h-3 w-3 rounded-[3px]"
              />
              <span
                style={{ backgroundColor: 'var(--fs-heat-2)' }}
                className="h-3 w-3 rounded-[3px]"
              />
              <span
                style={{ backgroundColor: 'var(--fs-heat-3)' }}
                className="h-3 w-3 rounded-[3px]"
              />
              <span>More</span>
            </div>
          </div>

          <div
            aria-label="28-day study consistency grid"
            className="grid grid-cols-7 gap-2"
          >
            {stats.heatmapDays.map((day) => {
              let inlineStyle: React.CSSProperties | undefined;
              let textClass = 'text-[var(--fs-text-soft)] bg-[var(--fs-surface-subtle)] border-[var(--fs-border)]';
              if (day.minutes >= 60) {
                inlineStyle = {
                  backgroundColor: 'var(--fs-heat-3)',
                  color: 'var(--fs-heat-3-ink)',
                  borderColor: 'var(--fs-heat-3)',
                };
                textClass = 'font-bold';
              } else if (day.minutes >= 30) {
                inlineStyle = {
                  backgroundColor: 'var(--fs-heat-2)',
                  borderColor: 'var(--fs-heat-2)',
                };
                textClass = 'font-semibold text-[var(--fs-text)]';
              } else if (day.minutes > 0) {
                inlineStyle = {
                  backgroundColor: 'var(--fs-heat-1)',
                  borderColor: 'var(--fs-heat-1)',
                };
                textClass = 'text-[var(--fs-text)]';
              }

              return (
                <div
                  key={day.date}
                  style={inlineStyle}
                  title={`${formatDisplayDate(day.date)}: ${day.minutes} mins`}
                  className={`font-mono-tabular flex aspect-square flex-col items-center justify-center rounded-lg border text-xs transition-transform duration-150 hover:scale-105 ${textClass} ${
                    day.isToday
                      ? 'ring-2 ring-[var(--fs-secondary)] ring-offset-1 ring-offset-[var(--fs-surface)]'
                      : ''
                  }`}
                >
                  <span>{day.dayNum}</span>
                </div>
              );
            })}
          </div>

          <p className="text-xs text-[var(--fs-text-muted)]">
            Today is outlined in blue. Hover any date to inspect total minutes studied.
          </p>
        </div>
      </section>

      {/* Subject Health Map + Before -> After Confidence Growth Tracker */}
      <section aria-labelledby="subject-health-heading" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="subject-health-heading"
            className="font-display text-lg font-semibold text-[var(--fs-text)]"
          >
            Subject Health &amp; Confidence Growth
          </h2>
          <span className="text-xs text-[var(--fs-text-muted)]">
            Tracks recency, average confidence, and before → after progress per subject
          </span>
        </div>

        {stats.subjectList.length === 0 ? (
          <div className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface)] p-6 text-sm text-[var(--fs-text-muted)]">
            Log sessions across your subjects to see live health status and confidence growth here.
          </div>
        ) : (
          <div
            data-testid="subject-health-grid"
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            {[...stats.subjectList]
              .sort((a, b) => {
                const order = { critical: 0, warning: 1, healthy: 2 };
                return order[a.status] - order[b.status];
              })
              .map((sub) => {
                const hasTrend = sub.sessionsCount >= 2;
                const deltaColor =
                  sub.confidenceDelta > 0
                    ? 'text-[var(--fs-positive)]'
                    : sub.confidenceDelta < 0
                    ? 'text-[var(--fs-danger)]'
                    : 'text-[var(--fs-text-muted)]';

                return (
                  <div
                    key={sub.subject}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface)] p-5"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-baseline justify-between gap-3">
                        <h3 className="font-display text-base font-semibold text-[var(--fs-text)]">
                          {sub.subject}
                        </h3>
                        <span className={`text-xs font-semibold ${HEALTH_TEXT[sub.status]}`}>
                          {sub.statusLabel}
                        </span>
                      </div>
                      <div className="font-mono-tabular text-sm text-[var(--fs-text)]">
                        {(sub.totalMinutes / 60).toFixed(1)}h total · {sub.avgConfidence.toFixed(1)}/5 avg
                      </div>
                    </div>

                    {/* Confidence Growth Row (Before -> After + Sparkline) */}
                    <div className="flex items-center justify-between gap-3 border-t border-[var(--fs-border)] pt-3">
                      <div className="flex items-center gap-1.5 text-xs">
                        {hasTrend ? (
                          <>
                            {sub.confidenceDelta > 0 && (
                              <TrendingUp
                                className="h-3.5 w-3.5 text-[var(--fs-positive)]"
                                aria-hidden="true"
                              />
                            )}
                            {sub.confidenceDelta < 0 && (
                              <TrendingDown
                                className="h-3.5 w-3.5 text-[var(--fs-danger)]"
                                aria-hidden="true"
                              />
                            )}
                            <span className="font-mono-tabular font-semibold text-[var(--fs-text)]">
                              {sub.firstConfidence} → {sub.latestConfidence}
                            </span>
                            <span className={`font-mono-tabular font-semibold ${deltaColor}`}>
                              {sub.confidenceDelta > 0
                                ? `(+${sub.confidenceDelta})`
                                : sub.confidenceDelta < 0
                                ? `(${sub.confidenceDelta})`
                                : '(steady)'}
                            </span>
                          </>
                        ) : (
                          <span className="text-[var(--fs-text-muted)]">
                            First session: {sub.latestConfidence}/5
                          </span>
                        )}
                      </div>
                      <ConfidenceSparkline history={sub.confidenceHistory} />
                    </div>

                    <div className="text-xs text-[var(--fs-text-muted)]">
                      Last studied{' '}
                      {sub.daysSinceLast === 0 ? 'today' : `${sub.daysSinceLast}d ago`} ·{' '}
                      {sub.activeDaysCount} active day{sub.activeDaysCount === 1 ? '' : 's'}
                    </div>
                  </div>
                );
              })}
          </div>
        )}
      </section>
    </div>
  );
}
