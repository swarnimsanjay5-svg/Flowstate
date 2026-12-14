import { useState } from 'react';
import { motion } from 'motion/react';
import { CalendarPlus, Play, Trash2 } from 'lucide-react';
import type { AnalyticsSummary, ExamItem } from '../types/study';
import { diffDays, formatDisplayDate, getTodayIso, shiftIsoDate } from '../utils/dateUtils';
import { validateExamInput } from '../utils/validation';

interface PlannerTabProps {
  stats: AnalyticsSummary;
  exams: ExamItem[];
  knownSubjects: string[];
  weeklyGoalHours: number;
  plannedStudyDays: number;
  onUpdateGoal: (hours: number, days: number) => void;
  onAddExam: (exam: Omit<ExamItem, 'id'>) => void;
  onDeleteExam: (id: string) => void;
  onLaunchFocus: (subject: string, topic: string, minutes?: number) => void;
}

export function PlannerTab({
  stats,
  exams,
  knownSubjects,
  weeklyGoalHours,
  plannedStudyDays,
  onUpdateGoal,
  onAddExam,
  onDeleteExam,
  onLaunchFocus,
}: PlannerTabProps) {
  const [examSubject, setExamSubject] = useState<string>('Science');
  const [examTitle, setExamTitle] = useState<string>('');
  const [examDate, setExamDate] = useState<string>(() =>
    shiftIsoDate(getTodayIso(), 14)
  );
  const [examError, setExamError] = useState<string>('');

  const dailyTarget = weeklyGoalHours / Math.max(1, plannedStudyDays);

  const planSubjects = stats.subjectList.length
    ? stats.subjectList
    : [
        { subject: 'Mathematics', weekMinutes: 0, avgConfidence: 3 },
        { subject: 'Science', weekMinutes: 0, avgConfidence: 3 },
        { subject: 'English', weekMinutes: 0, avgConfidence: 3 },
      ];

  const weights = planSubjects.map((s) => {
    const hasUpcomingExam = exams.some(
      (ex) =>
        ex.subject === s.subject &&
        diffDays(stats.today, ex.date) >= 0 &&
        diffDays(stats.today, ex.date) <= 21
    );
    return 6 - s.avgConfidence + (hasUpcomingExam ? 2.5 : 0);
  });
  const weightSum = weights.reduce((a, b) => a + b, 0) || 1;

  const handleExamSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = validateExamInput(examSubject, examTitle, examDate);
    if (!res.valid) {
      setExamError(res.firstError);
      return;
    }
    onAddExam({
      subject: examSubject,
      title: examTitle.trim(),
      date: examDate.trim(),
    });
    setExamTitle('');
    setExamError('');
  };

  const sortedExams = [...exams].sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div className="flex flex-col gap-8">
      {/* Weekly Study Goal & Weighted Subject Allocation */}
      <section className="flex flex-col gap-6 rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface)] p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--fs-border)] pb-4">
          <div>
            <h1 className="font-display text-xl font-bold text-[var(--fs-text)]">
              Weekly Study Planner
            </h1>
            <p className="mt-0.5 text-sm text-[var(--fs-text-muted)]">
              Set your weekly hours target and see smart allocation weighted toward weaker subjects and upcoming exams
            </p>
          </div>
          <span className="font-mono-tabular text-sm font-semibold text-[var(--fs-accent-text)]">
            Pace: {dailyTarget.toFixed(1)} h / study day
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="planner-goal-hours"
              className="text-xs font-medium text-[var(--fs-text-muted)]"
            >
              Weekly Goal (Hours)
            </label>
            <input
              id="planner-goal-hours"
              type="number"
              min={1}
              max={80}
              step={0.5}
              value={weeklyGoalHours}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (Number.isFinite(v) && v >= 1 && v <= 80) {
                  onUpdateGoal(v, plannedStudyDays);
                }
              }}
              className="font-mono-tabular min-h-[44px] rounded-lg border border-[var(--fs-border-strong)] bg-[var(--fs-surface-subtle)] px-3.5 text-sm text-[var(--fs-text)] focus:border-[var(--fs-accent)] focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="planner-study-days"
              className="text-xs font-medium text-[var(--fs-text-muted)]"
            >
              Planned Study Days / Week
            </label>
            <select
              id="planner-study-days"
              value={plannedStudyDays}
              onChange={(e) =>
                onUpdateGoal(weeklyGoalHours, Number(e.target.value))
              }
              className="min-h-[44px] rounded-lg border border-[var(--fs-border-strong)] bg-[var(--fs-surface-subtle)] px-3.5 text-sm text-[var(--fs-text)] focus:border-[var(--fs-accent)] focus:outline-none"
            >
              <option value={5}>5 days / week</option>
              <option value={6}>6 days / week</option>
              <option value={7}>7 days / week</option>
            </select>
          </div>

          <div className="flex flex-col justify-end gap-1.5 pb-1">
            <span className="text-xs font-medium text-[var(--fs-text-muted)]">
              Last 7 days progress
            </span>
            <div className="font-mono-tabular text-sm font-semibold text-[var(--fs-text)]">
              {stats.weekHours.toFixed(1)}h logged · {stats.hoursShort.toFixed(1)}h remaining ({stats.goalPct}%)
            </div>
          </div>
        </div>

        <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--fs-surface-raised)]">
          <motion.div
            initial={false}
            animate={{ width: `${stats.goalPct}%` }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="h-full rounded-full bg-[var(--fs-accent)]"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {planSubjects.map((sub, i) => {
            const targetHours = stats.goalHours * (weights[i] / weightSum);
            const loggedHours = sub.weekMinutes / 60;
            const pct = Math.min(
              100,
              Math.round((loggedHours / Math.max(0.25, targetHours)) * 100)
            );
            return (
              <div
                key={sub.subject}
                className="flex flex-col gap-2.5 rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface-subtle)] p-4"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-semibold text-[var(--fs-text)]">{sub.subject}</span>
                  <span className="font-mono-tabular text-xs font-medium text-[var(--fs-secondary)]">
                    {loggedHours.toFixed(1)}h / {targetHours.toFixed(1)}h
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--fs-surface-raised)]">
                  <div
                    style={{ width: `${pct}%` }}
                    className="h-full rounded-full bg-[var(--fs-secondary)] transition-all duration-300"
                  />
                </div>
                <span className="text-xs text-[var(--fs-text-muted)]">
                  Suggested share: {Math.round((weights[i] / weightSum) * 100)}% of weekly goal
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Exam Countdown + Revision Radar */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Exam Countdown */}
        <section className="flex flex-col gap-5 rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface)] p-5 sm:p-6 lg:col-span-6">
          <div className="border-b border-[var(--fs-border)] pb-4">
            <h2 className="font-display text-lg font-semibold text-[var(--fs-text)]">
              Exam Countdown
            </h2>
            <p className="mt-0.5 text-sm text-[var(--fs-text-muted)]">
              Track upcoming tests and boost priority automatically in Revision Radar
            </p>
          </div>

          <form onSubmit={handleExamSubmit} noValidate className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="exam-subject"
                  className="text-xs font-medium text-[var(--fs-text-muted)]"
                >
                  Subject
                </label>
                <select
                  id="exam-subject"
                  value={examSubject}
                  onChange={(e) => setExamSubject(e.target.value)}
                  className="min-h-[42px] rounded-lg border border-[var(--fs-border-strong)] bg-[var(--fs-surface-subtle)] px-3 text-sm text-[var(--fs-text)] focus:border-[var(--fs-accent)] focus:outline-none"
                >
                  {knownSubjects.map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="exam-date"
                  className="text-xs font-medium text-[var(--fs-text-muted)]"
                >
                  Exam Date
                </label>
                <input
                  id="exam-date"
                  type="date"
                  value={examDate}
                  min={getTodayIso()}
                  onChange={(e) => {
                    setExamDate(e.target.value);
                    setExamError('');
                  }}
                  className="font-mono-tabular min-h-[42px] rounded-lg border border-[var(--fs-border-strong)] bg-[var(--fs-surface-subtle)] px-3 text-sm text-[var(--fs-text)] focus:border-[var(--fs-accent)] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="flex-1">
                <label htmlFor="exam-title" className="sr-only">
                  Assessment Name
                </label>
                <input
                  id="exam-title"
                  type="text"
                  maxLength={60}
                  value={examTitle}
                  onChange={(e) => {
                    setExamTitle(e.target.value);
                    setExamError('');
                  }}
                  placeholder="Assessment name (e.g. Mock Paper 1)"
                  className="min-h-[42px] w-full rounded-lg border border-[var(--fs-border-strong)] bg-[var(--fs-surface-subtle)] px-3.5 text-sm text-[var(--fs-text)] placeholder:text-[var(--fs-text-soft)] focus:border-[var(--fs-accent)] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[var(--fs-accent)] px-4 text-xs font-semibold text-[var(--fs-accent-ink)] transition-colors hover:bg-[var(--fs-accent-hover)]"
              >
                <CalendarPlus className="h-4 w-4" aria-hidden="true" />
                <span>Add Exam</span>
              </button>
            </div>
            {examError && (
              <p role="alert" className="text-xs font-medium text-[var(--fs-danger)]">
                {examError}
              </p>
            )}
          </form>

          {sortedExams.length === 0 ? (
            <p className="rounded-lg border border-dashed border-[var(--fs-border-strong)] bg-[var(--fs-surface-subtle)] p-5 text-sm text-[var(--fs-text-muted)]">
              No exams scheduled yet. Add an assessment date above to see daily pacing recommendations.
            </p>
          ) : (
            <div className="flex flex-col divide-y divide-[var(--fs-border)]">
              {sortedExams.map((ex) => {
                const daysLeft = diffDays(stats.today, ex.date);
                const subInfo = stats.subjectList.find(
                  (s) => s.subject === ex.subject
                );
                const urgencyColor =
                  daysLeft <= 7
                    ? 'text-[var(--fs-danger)]'
                    : daysLeft <= 21
                    ? 'text-[var(--fs-warning)]'
                    : 'text-[var(--fs-positive)]';
                const pacingNote =
                  daysLeft <= 7
                    ? `High urgency: run short daily past-paper recall for ${ex.subject}.`
                    : `Space 2–3 focused blocks per week across the next ${Math.max(
                        1,
                        Math.floor(daysLeft / 7)
                      )} weeks.`;

                return (
                  <div
                    key={ex.id}
                    className="flex flex-col gap-1.5 py-4 first:pt-1 last:pb-0"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <div className="flex items-baseline gap-2">
                        <span className="text-sm font-semibold text-[var(--fs-text)]">
                          {ex.title}
                        </span>
                        <span className="text-xs font-medium text-[var(--fs-secondary)]">
                          {ex.subject}
                        </span>
                      </div>
                      <span
                        className={`font-mono-tabular text-xs font-semibold ${urgencyColor}`}
                      >
                        {daysLeft < 0
                          ? 'Passed'
                          : daysLeft === 0
                          ? 'Today'
                          : `${daysLeft}d left`}
                      </span>
                    </div>
                    <div className="text-xs text-[var(--fs-text-muted)]">
                      {formatDisplayDate(ex.date)} ·{' '}
                      {subInfo
                        ? `Avg confidence ${subInfo.avgConfidence.toFixed(1)}/5`
                        : 'No sessions logged yet'}
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-xs text-[var(--fs-text-muted)]">
                        {pacingNote}
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeleteExam(ex.id)}
                        aria-label={`Remove exam ${ex.title}`}
                        className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-md border border-[var(--fs-border)] px-2.5 text-xs text-[var(--fs-text-muted)] transition-colors hover:border-rose-500/40 hover:text-[var(--fs-danger)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Revision Radar */}
        <section className="flex flex-col gap-5 rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface)] p-5 sm:p-6 lg:col-span-6">
          <div className="border-b border-[var(--fs-border)] pb-4">
            <h2 className="font-display text-lg font-semibold text-[var(--fs-text)]">
              Revision Radar
            </h2>
            <p className="mt-0.5 text-sm text-[var(--fs-text-muted)]">
              Spaced-repetition priority scored from low confidence, days elapsed, and exam proximity
            </p>
          </div>

          {stats.radarItems.length === 0 ? (
            <p className="rounded-lg border border-dashed border-[var(--fs-border-strong)] bg-[var(--fs-surface-subtle)] p-5 text-sm text-[var(--fs-text-muted)]">
              Topics appear here automatically after you log your first study session.
            </p>
          ) : (
            <div className="flex flex-col divide-y divide-[var(--fs-border)]">
              {stats.radarItems.slice(0, 6).map((item) => {
                const tierColor =
                  item.tier === 'High'
                    ? 'text-[var(--fs-danger)]'
                    : item.tier === 'Medium'
                    ? 'text-[var(--fs-warning)]'
                    : 'text-[var(--fs-positive)]';

                return (
                  <div
                    key={`${item.subject}-${item.topic}`}
                    className="flex flex-col gap-1.5 py-4 first:pt-1 last:pb-0"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-semibold text-[var(--fs-text)]">
                        {item.subject} · {item.topic}
                      </span>
                      <span
                        className={`font-mono-tabular text-xs font-semibold ${tierColor}`}
                      >
                        {item.score}/100 ({item.tier})
                      </span>
                    </div>
                    <div className="text-xs text-[var(--fs-text-muted)] tabular-nums">
                      Confidence {item.avgConfidence.toFixed(1)}/5 ·{' '}
                      {item.daysAgo === 0 ? 'Studied today' : `${item.daysAgo}d ago`} ·{' '}
                      {item.revisions} review{item.revisions === 1 ? '' : 's'}
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <span className="text-xs text-[var(--fs-text-muted)]">
                        {item.action}
                      </span>
                      <button
                        type="button"
                        onClick={() => onLaunchFocus(item.subject, item.topic, 25)}
                        className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-[var(--fs-accent)] bg-[var(--fs-surface-subtle)] px-3 text-xs font-semibold text-[var(--fs-accent-text)] transition-colors hover:bg-[var(--fs-accent-soft)]"
                      >
                        <Play className="h-3 w-3" aria-hidden="true" />
                        <span>Focus 25m</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
