import { useEffect, useRef, useState } from 'react';
import { Award, CheckCircle2, FileText, Printer, Send } from 'lucide-react';
import type { AnalyticsSummary, AppState, CoachMessage } from '../types/study';
import { buildReportPlainText, computeStudyDna } from '../utils/analytics';
import { triggerTextDownload } from '../utils/storage';

interface InsightsTabProps {
  state: AppState;
  stats: AnalyticsSummary;
  onAskCoach: (question: string) => void;
  onToast: (message: string) => void;
}

const QUICK_PROMPTS = [
  'What should I study next?',
  'Analyse my weakest subject',
  'Am I on track for my weekly goal?',
  'Build me a 60-minute plan',
  'Check my exam readiness',
];

export function InsightsTab({
  state,
  stats,
  onAskCoach,
  onToast,
}: InsightsTabProps) {
  const [question, setQuestion] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  const dna = computeStudyDna(state, stats);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [state.coachMessages.length]);

  const handleCoachSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = question.trim();
    if (!trimmed) return;
    setQuestion('');
    onAskCoach(trimmed);
  };

  const weekSubjects = new Set(stats.weekSessions.map((s) => s.subject));
  const weekDays = new Set(stats.weekSessions.map((s) => s.date));
  const tackledHard = stats.weekSessions.some((s) => s.confidence <= 3);

  const challenges = [
    {
      title: 'Balanced Week: Study 3+ distinct subjects in last 7 days',
      done: weekSubjects.size >= 3,
      progress: `${weekSubjects.size}/3`,
    },
    {
      title: 'Steady Rhythm: Study on 4+ separate days this week',
      done: weekDays.size >= 4,
      progress: `${weekDays.size}/4`,
    },
    {
      title: 'Growth Mindset: Revise a challenging topic (confidence ≤ 3)',
      done: tackledHard,
      progress: tackledHard ? 'Complete' : '0/1',
    },
  ];

  const milestones = [
    { name: 'First Sprint', earned: state.sessions.length >= 1 },
    { name: '3-Day Rhythm', earned: stats.bestStreak >= 3 },
    { name: 'Focus Finisher', earned: state.timer.completedPomodoros >= 1 },
    { name: 'Balanced Scholar', earned: weekSubjects.size >= 3 },
    { name: 'Goal Achiever', earned: stats.goalPct >= 100 },
  ];

  const neglected = stats.subjectList.filter((s) => s.daysSinceLast >= 3);
  const topRecs = stats.radarItems.slice(0, 3);

  const handleExportTxt = () => {
    const txt = buildReportPlainText(stats);
    triggerTextDownload(txt, `flowstate-weekly-report-${stats.today}.txt`);
    onToast('Weekly report exported as .txt.');
  };

  return (
    <div className="flex flex-col gap-8">
      {/* Study DNA + StudyQuest */}
      <div className="no-print grid gap-6 lg:grid-cols-12">
        {/* Study DNA */}
        <section className="flex flex-col gap-5 rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface)] p-5 sm:p-6 lg:col-span-6">
          <div className="border-b border-[var(--fs-border)] pb-4">
            <h1 className="font-display text-lg font-semibold text-[var(--fs-text)]">
              Study DNA
            </h1>
            <p className="mt-0.5 text-sm text-[var(--fs-text-muted)]">
              Patterns distilled directly from your study log
            </p>
          </div>

          {!dna ? (
            <p className="text-sm text-[var(--fs-text-muted)]">
              Log study sessions to generate your personal Study DNA profile.
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-lg bg-[var(--fs-surface-subtle)] p-4">
                <span className="text-xs text-[var(--fs-text-muted)]">
                  Most consistent subject
                </span>
                <div className="font-display mt-1 text-lg font-bold text-[var(--fs-accent-text)]">
                  {dna.mostConsistent.subject}
                </div>
                <span className="text-xs text-[var(--fs-text-muted)] tabular-nums">
                  {dna.mostConsistent.activeDaysCount} active days ·{' '}
                  {(dna.mostConsistent.totalMinutes / 60).toFixed(1)}h
                </span>
              </div>

              <div className="rounded-lg bg-[var(--fs-surface-subtle)] p-4">
                <span className="text-xs text-[var(--fs-text-muted)]">
                  Most neglected subject
                </span>
                <div className="font-display mt-1 text-lg font-bold text-[var(--fs-warning)]">
                  {dna.mostNeglected.subject}
                </div>
                <span className="text-xs text-[var(--fs-text-muted)] tabular-nums">
                  {dna.mostNeglected.daysSinceLast === 0
                    ? 'Studied today'
                    : `${dna.mostNeglected.daysSinceLast}d since last review`}
                </span>
              </div>

              <div className="rounded-lg bg-[var(--fs-surface-subtle)] p-4">
                <span className="text-xs text-[var(--fs-text-muted)]">
                  Average confidence
                </span>
                <div className="font-mono-tabular mt-1 text-lg font-bold text-[var(--fs-text)]">
                  {dna.avgConfidence.toFixed(1)} / 5.0
                </div>
                <span className="text-xs text-[var(--fs-text-muted)]">
                  Across {state.sessions.length} logged session
                  {state.sessions.length === 1 ? '' : 's'}
                </span>
              </div>

              <div className="rounded-lg bg-[var(--fs-surface-subtle)] p-4">
                <span className="text-xs text-[var(--fs-text-muted)]">
                  Peak weekday &amp; rhythm
                </span>
                <div className="font-display mt-1 text-lg font-bold text-[var(--fs-secondary)]">
                  {dna.peakWeekday}
                </div>
                <span className="text-xs text-[var(--fs-text-muted)]">
                  {dna.rhythmLabel}
                </span>
              </div>
            </div>
          )}
        </section>

        {/* StudyQuest Balanced Progression */}
        <section className="flex flex-col gap-5 rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface)] p-5 sm:p-6 lg:col-span-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--fs-border)] pb-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-[var(--fs-text)]">
                StudyQuest
              </h2>
              <p className="mt-0.5 text-sm text-[var(--fs-text-muted)]">
                Steady-habit progression capped at 90m/session to prevent burnout
              </p>
            </div>
            <span className="font-mono-tabular text-sm font-semibold text-[var(--fs-accent-text)]">
              Level {stats.level} · {stats.xp} XP
            </span>
          </div>

          <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--fs-surface-raised)]">
            <div
              style={{ width: `${stats.levelProgressPct}%` }}
              className="h-full rounded-full bg-[var(--fs-secondary)] transition-all duration-300"
            />
          </div>

          <div className="divide-y divide-[var(--fs-border)]">
            {challenges.map((ch) => (
              <div
                key={ch.title}
                className="flex items-center justify-between gap-3 py-2.5 text-sm"
              >
                <span className="text-[var(--fs-text)]">{ch.title}</span>
                <span
                  className={`font-mono-tabular shrink-0 text-xs font-semibold ${
                    ch.done ? 'text-[var(--fs-positive)]' : 'text-[var(--fs-text-muted)]'
                  }`}
                >
                  {ch.progress}
                </span>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-xs">
            {milestones.map((m) => (
              <span
                key={m.name}
                className={`inline-flex items-center gap-1.5 ${
                  m.earned
                    ? 'font-semibold text-[var(--fs-accent-text)]'
                    : 'text-[var(--fs-text-soft)]'
                }`}
              >
                {m.earned ? (
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Award className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{m.name}</span>
              </span>
            ))}
          </div>
        </section>
      </div>

      {/* SprintBot Study Coach (Offline, Data-Grounded) */}
      <section className="no-print flex flex-col gap-5 rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface)] p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--fs-border)] pb-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[var(--fs-text)]">
              SprintBot Study Coach
            </h2>
            <p className="mt-0.5 text-sm text-[var(--fs-text-muted)]">
              Gives tailored study advice directly from your logged dashboard data — runs 100% locally in your browser
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => onAskCoach(prompt)}
              className="min-h-[36px] rounded-lg border border-[var(--fs-border-strong)] bg-[var(--fs-surface-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--fs-secondary)] transition-colors hover:border-[var(--fs-secondary)]"
            >
              {prompt}
            </button>
          ))}
        </div>

        <div
          data-testid="coach-chat-log"
          aria-live="polite"
          className="flex max-h-[320px] flex-col gap-3 overflow-y-auto rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface-subtle)] p-4"
        >
          {state.coachMessages.length === 0 ? (
            <div className="max-w-[85%] self-start rounded-lg bg-[var(--fs-surface-raised)] px-4 py-3 text-sm leading-relaxed text-[var(--fs-text)]">
              Hi! I am SprintBot. Tap any prompt above or ask me what to study next, how
              your weekly goal is pacing, or for a 60-minute revision plan based on your
              sessions.
            </div>
          ) : (
            state.coachMessages.map((msg: CoachMessage) => (
              <div
                key={msg.id}
                className={`max-w-[85%] rounded-lg px-4 py-3 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'self-end bg-[var(--fs-accent)] font-medium text-[var(--fs-accent-ink)]'
                    : 'self-start bg-[var(--fs-surface-raised)] text-[var(--fs-text)]'
                }`}
              >
                {msg.text}
              </div>
            ))
          )}
          <div ref={chatEndRef} />
        </div>

        <form onSubmit={handleCoachSubmit} className="flex flex-wrap items-center gap-3">
          <label htmlFor="coach-input" className="sr-only">
            Ask SprintBot a question
          </label>
          <input
            id="coach-input"
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask about neglected subjects, revision priorities, or weekly targets…"
            className="min-h-[44px] min-w-[220px] flex-1 rounded-lg border border-[var(--fs-border-strong)] bg-[var(--fs-surface-subtle)] px-3.5 text-sm text-[var(--fs-text)] placeholder:text-[var(--fs-text-soft)] focus:border-[var(--fs-accent)] focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[var(--fs-accent)] px-5 text-sm font-semibold text-[var(--fs-accent-ink)] transition-colors hover:bg-[var(--fs-accent-hover)]"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span>Ask Coach</span>
          </button>
        </form>
      </section>

      {/* Printable Weekly Intelligence Report */}
      <section className="print-report flex flex-col gap-5 rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface)] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--fs-border)] pb-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[var(--fs-text)]">
              Weekly Intelligence Report
            </h2>
            <p className="mt-0.5 text-sm text-[var(--fs-text-muted)]">
              Summary ready for PDF printing or plain-text download
            </p>
          </div>
          <div className="no-print flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--fs-border-strong)] bg-[var(--fs-surface-raised)] px-3.5 text-xs font-medium text-[var(--fs-text)] transition-colors hover:border-[var(--fs-accent)]"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Print / Save PDF</span>
            </button>
            <button
              type="button"
              onClick={handleExportTxt}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--fs-border-strong)] bg-[var(--fs-surface-raised)] px-3.5 text-xs font-medium text-[var(--fs-text)] transition-colors hover:border-[var(--fs-accent)]"
            >
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Export .TXT</span>
            </button>
          </div>
        </div>

        {state.sessions.length === 0 ? (
          <p className="text-sm text-[var(--fs-text-muted)]">
            Log sessions to generate your personalised Weekly Intelligence Report.
          </p>
        ) : (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-lg bg-[var(--fs-surface-subtle)] p-4">
                <span className="text-xs text-[var(--fs-text-muted)]">Weekly hours</span>
                <div className="font-mono-tabular mt-1 text-base font-bold text-[var(--fs-text)]">
                  {stats.weekHours.toFixed(1)}h / {stats.goalHours.toFixed(1)}h (
                  {stats.goalPct}%)
                </div>
                <span className="text-xs text-[var(--fs-text-muted)]">
                  {stats.wowInsight
                    ? `${stats.wowInsight.pctDelta >= 0 ? '+' : ''}${stats.wowInsight.pctDelta}% vs previous 7 days`
                    : 'First active 7-day window'}
                </span>
              </div>

              <div className="rounded-lg bg-[var(--fs-surface-subtle)] p-4">
                <span className="text-xs text-[var(--fs-text-muted)]">
                  Lowest confidence
                </span>
                <div className="font-display mt-1 text-base font-bold text-[var(--fs-text)]">
                  {stats.weakestSubject
                    ? `${stats.weakestSubject.subject} (${stats.weakestSubject.avgConfidence.toFixed(1)}/5)`
                    : 'Balanced'}
                </div>
                <span className="text-xs text-[var(--fs-text-muted)]">
                  {stats.active28} active days in last 28 days
                </span>
              </div>

              <div className="rounded-lg bg-[var(--fs-surface-subtle)] p-4">
                <span className="text-xs text-[var(--fs-text-muted)]">
                  Neglected subjects (3d+)
                </span>
                <div className="font-display mt-1 text-base font-bold text-[var(--fs-text)]">
                  {neglected.length
                    ? neglected.map((n) => n.subject).join(', ')
                    : 'None'}
                </div>
                <span className="text-xs text-[var(--fs-text-muted)]">
                  {neglected.length
                    ? 'Needs immediate spaced review'
                    : 'All subjects studied recently'}
                </span>
              </div>
            </div>

            <div className="rounded-lg bg-[var(--fs-surface-subtle)] p-4">
              <span className="text-xs font-medium text-[var(--fs-text-muted)]">
                Recommended next week priorities
              </span>
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-[var(--fs-text)]">
                {topRecs.map((r) => (
                  <li key={`${r.subject}-${r.topic}`}>
                    <strong className="font-semibold">
                      {r.subject} · {r.topic}
                    </strong>{' '}
                    (Priority {r.score}/100) — {r.action}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
