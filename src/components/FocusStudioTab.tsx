import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CheckCircle2,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { FocusBackdrop, TimerMode, TimerState } from '../types/study';

interface FocusStudioTabProps {
  timer: TimerState;
  knownSubjects: string[];
  onSetMode: (mode: TimerMode, minutes: number) => void;
  onToggleRunning: () => void;
  onReset: () => void;
  onCompleteAndLog: () => void;
  onUpdateMeta: (patch: Partial<TimerState>) => void;
}

const MODES: { id: TimerMode; label: string; minutes: number }[] = [
  { id: 'focus', label: 'Focus 25m', minutes: 25 },
  { id: 'focus50', label: 'Deep 50m', minutes: 50 },
  { id: 'short', label: 'Short Break 5m', minutes: 5 },
  { id: 'long', label: 'Long Break 15m', minutes: 15 },
];

const MODE_TITLES: Record<TimerMode, string> = {
  focus: 'Focus Sprint',
  focus50: 'Deep Focus Block',
  short: 'Short Break',
  long: 'Long Break',
};

export function FocusStudioTab({
  timer,
  knownSubjects,
  onSetMode,
  onToggleRunning,
  onReset,
  onCompleteAndLog,
  onUpdateMeta,
}: FocusStudioTabProps) {
  const [overlayOpen, setOverlayOpen] = useState(false);
  const [ambientOn, setAmbientOn] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const oscRef = useRef<OscillatorNode | null>(null);

  useEffect(() => {
    return () => {
      try {
        oscRef.current?.stop();
      } catch {
        // Ignore teardown errors
      }
    };
  }, []);

  const toggleAmbient = () => {
    try {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtor) return;

      if (ambientOn) {
        oscRef.current?.stop();
        oscRef.current = null;
        setAmbientOn(false);
        return;
      }

      const ctx = audioCtxRef.current || new AudioCtor();
      audioCtxRef.current = ctx;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(174, ctx.currentTime);
      gain.gain.setValueAtTime(0.02, ctx.currentTime);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      oscRef.current = osc;
      setAmbientOn(true);
    } catch {
      setAmbientOn(false);
    }
  };

  const mins = Math.floor(timer.remainingSec / 60);
  const secs = timer.remainingSec % 60;
  const timeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const isBreak = timer.mode === 'short' || timer.mode === 'long';
  const progress =
    timer.durationSec > 0
      ? (timer.durationSec - timer.remainingSec) / timer.durationSec
      : 0;
  const circumference = 2 * Math.PI * 96;
  const dashOffset = circumference * (1 - progress);

  const backdropStyle: Record<FocusBackdrop, string> = {
    obsidian: 'bg-[#090b10]',
    mist: 'bg-[radial-gradient(circle_at_25%_20%,rgba(56,189,248,0.14),transparent_45%),#090b10]',
    aurora:
      'bg-[radial-gradient(circle_at_75%_80%,rgba(184,255,44,0.12),transparent_48%),#090b10]',
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Timer Stage */}
      <section className="flex flex-col gap-6 rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface)] p-5 sm:p-6 lg:col-span-7">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--fs-border)] pb-4">
          <div>
            <h1 className="font-display text-xl font-bold text-[var(--fs-text)]">
              Focus Studio
            </h1>
            <p className="mt-0.5 text-sm text-[var(--fs-text-muted)]">
              Timed Pomodoro sprints that log directly into your study history
            </p>
          </div>
          <span
            data-testid="pomodoro-count"
            className="font-mono-tabular text-xs font-semibold text-[var(--fs-accent-text)]"
          >
            {timer.completedPomodoros} completed
          </span>
        </div>

        {/* Mode Selector */}
        <div
          role="group"
          aria-label="Focus timer modes"
          className="grid grid-cols-2 gap-2 sm:grid-cols-4"
        >
          {MODES.map((m) => {
            const active =
              timer.mode === m.id && timer.durationSec === m.minutes * 60;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onSetMode(m.id, m.minutes)}
                className={`min-h-[40px] rounded-lg border px-3 text-xs font-semibold whitespace-nowrap transition-colors ${
                  active
                    ? 'border-[var(--fs-accent)] bg-[var(--fs-surface-raised)] text-[var(--fs-accent-text)]'
                    : 'border-[var(--fs-border)] bg-[var(--fs-surface-subtle)] text-[var(--fs-text-muted)] hover:border-[var(--fs-border-strong)] hover:text-[var(--fs-text)]'
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </div>

        {/* Ring Display */}
        <div className="flex flex-col items-center justify-center gap-6 rounded-xl bg-[var(--fs-surface-subtle)] px-4 py-8">
          <div className="relative grid h-[220px] w-[220px] place-items-center">
            <svg
              viewBox="0 0 220 220"
              aria-hidden="true"
              className="h-[220px] w-[220px] -rotate-90"
            >
              <circle
                cx="110"
                cy="110"
                r="96"
                fill="none"
                stroke="var(--fs-ring-track)"
                strokeWidth="8"
              />
              <motion.circle
                cx="110"
                cy="110"
                r="96"
                fill="none"
                stroke={isBreak ? 'var(--fs-secondary)' : 'var(--fs-accent)'}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                animate={{ strokeDashoffset: dashOffset }}
                transition={{ duration: 0.25, ease: 'linear' }}
              />
            </svg>

            <div className="absolute flex flex-col items-center text-center">
              <span className="text-xs font-medium text-[var(--fs-text-muted)]">
                {MODE_TITLES[timer.mode]}
              </span>
              <div
                data-testid="timer-display"
                className="font-mono-tabular mt-1 text-4xl font-bold tracking-tight text-[var(--fs-text)]"
              >
                {timeStr}
              </div>
              <span className="mt-1 max-w-[160px] truncate text-xs text-[var(--fs-text-muted)]">
                {timer.subject} · {timer.topic}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={onToggleRunning}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[var(--fs-accent)] px-5 py-2.5 text-sm font-semibold text-[var(--fs-accent-ink)] transition-colors hover:bg-[var(--fs-accent-hover)]"
            >
              {timer.isRunning ? (
                <>
                  <Pause className="h-4 w-4" aria-hidden="true" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {timer.remainingSec < timer.durationSec ? 'Resume' : 'Start'}
                  </span>
                </>
              )}
            </motion.button>

            <button
              type="button"
              onClick={onReset}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[var(--fs-border-strong)] bg-[var(--fs-surface-raised)] px-4 py-2.5 text-sm font-medium text-[var(--fs-text)] transition-colors hover:border-[var(--fs-accent)]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Reset</span>
            </button>

            <button
              type="button"
              onClick={onCompleteAndLog}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-sky-500/45 bg-[var(--fs-surface-raised)] px-4 py-2.5 text-sm font-medium text-[var(--fs-secondary)] transition-colors hover:border-sky-500"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>Complete &amp; Log</span>
            </button>
          </div>
        </div>
      </section>

      {/* Task Binding & Ambience Setup */}
      <section className="flex flex-col justify-between gap-6 rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface)] p-5 sm:p-6 lg:col-span-5">
        <div className="space-y-5">
          <div className="border-b border-[var(--fs-border)] pb-4">
            <h2 className="font-display text-lg font-semibold text-[var(--fs-text)]">
              Session Binding
            </h2>
            <p className="mt-0.5 text-sm text-[var(--fs-text-muted)]">
              Choose what you are studying so finished sprints log automatically
            </p>
          </div>

          <div className="space-y-4">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="focus-subject"
                className="text-xs font-medium text-[var(--fs-text-muted)]"
              >
                Active Subject
              </label>
              <select
                id="focus-subject"
                value={timer.subject}
                onChange={(e) => onUpdateMeta({ subject: e.target.value })}
                className="min-h-[44px] rounded-lg border border-[var(--fs-border-strong)] bg-[var(--fs-surface-subtle)] px-3.5 text-sm text-[var(--fs-text)] focus:border-[var(--fs-accent)] focus:outline-none"
              >
                {knownSubjects.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="focus-topic"
                className="text-xs font-medium text-[var(--fs-text-muted)]"
              >
                Current Topic or Task
              </label>
              <input
                id="focus-topic"
                type="text"
                maxLength={80}
                value={timer.topic}
                onChange={(e) => onUpdateMeta({ topic: e.target.value })}
                placeholder="e.g. Organic Chemistry — Alkenes"
                className="min-h-[44px] rounded-lg border border-[var(--fs-border-strong)] bg-[var(--fs-surface-subtle)] px-3.5 text-sm text-[var(--fs-text)] placeholder:text-[var(--fs-text-soft)] focus:border-[var(--fs-accent)] focus:outline-none"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="focus-confidence"
                  className="text-xs font-medium text-[var(--fs-text-muted)]"
                >
                  Confidence After Sprint
                </label>
                <select
                  id="focus-confidence"
                  value={timer.confidence}
                  onChange={(e) =>
                    onUpdateMeta({ confidence: Number(e.target.value) })
                  }
                  className="min-h-[44px] rounded-lg border border-[var(--fs-border-strong)] bg-[var(--fs-surface-subtle)] px-3.5 text-sm text-[var(--fs-text)] focus:border-[var(--fs-accent)] focus:outline-none"
                >
                  <option value={1}>1 — Struggling</option>
                  <option value={2}>2 — Needs review</option>
                  <option value={3}>3 — Fair</option>
                  <option value={4}>4 — Solid</option>
                  <option value={5}>5 — Mastered</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="focus-backdrop"
                  className="text-xs font-medium text-[var(--fs-text-muted)]"
                >
                  Fullscreen Backdrop
                </label>
                <select
                  id="focus-backdrop"
                  value={timer.envStyle}
                  onChange={(e) =>
                    onUpdateMeta({ envStyle: e.target.value as FocusBackdrop })
                  }
                  className="min-h-[44px] rounded-lg border border-[var(--fs-border-strong)] bg-[var(--fs-surface-subtle)] px-3.5 text-sm text-[var(--fs-text)] focus:border-[var(--fs-accent)] focus:outline-none"
                >
                  <option value="obsidian">Obsidian Dark</option>
                  <option value="mist">Cool Cyan Mist</option>
                  <option value="aurora">Lime Horizon</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--fs-border)] pt-4">
          <button
            type="button"
            onClick={toggleAmbient}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[var(--fs-border-strong)] bg-[var(--fs-surface-subtle)] px-3.5 text-xs font-medium text-[var(--fs-text)] transition-colors hover:border-[var(--fs-accent)]"
          >
            {ambientOn ? (
              <>
                <VolumeX className="h-4 w-4 text-[var(--fs-accent-text)]" aria-hidden="true" />
                <span>Ambient Tone: On</span>
              </>
            ) : (
              <>
                <Volume2 className="h-4 w-4 text-[var(--fs-text-muted)]" aria-hidden="true" />
                <span>Ambient Tone: Off</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setOverlayOpen(true)}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[var(--fs-accent)] bg-[var(--fs-surface-raised)] px-4 text-xs font-semibold text-[var(--fs-accent-text)] transition-colors hover:opacity-90"
          >
            <Maximize2 className="h-4 w-4" aria-hidden="true" />
            <span>Fullscreen Focus</span>
          </button>
        </div>
      </section>

      {/* Distraction-Free Fullscreen Overlay (always immersive dark backdrop for focus) */}
      <AnimatePresence>
        {overlayOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Distraction-free focus screen"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className={`fixed inset-0 z-50 flex flex-col items-center justify-center gap-8 px-6 text-center text-white ${backdropStyle[timer.envStyle]}`}
          >
            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-400">
                {MODE_TITLES[timer.mode]}
              </p>
              <p className="font-display text-lg font-semibold text-white">
                {timer.subject} · {timer.topic}
              </p>
            </div>

            <div className="font-mono-tabular text-6xl font-bold tracking-tight text-[#b8ff2c] sm:text-8xl">
              {timeStr}
            </div>

            <div className="h-2 w-full max-w-md overflow-hidden rounded-full bg-slate-800">
              <div
                style={{ width: `${Math.round(progress * 100)}%` }}
                className="h-full rounded-full bg-[#b8ff2c] transition-all duration-300"
              />
            </div>

            <p className="max-w-sm text-sm text-slate-400">
              Stay with one concept at a time. Pause or exit whenever you need a break.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onToggleRunning}
                className="min-h-[44px] rounded-lg bg-[#b8ff2c] px-5 py-2.5 text-sm font-semibold text-[#090b10]"
              >
                {timer.isRunning ? 'Pause' : 'Start / Resume'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onCompleteAndLog();
                  setOverlayOpen(false);
                }}
                className="min-h-[44px] rounded-lg border border-sky-400/50 bg-[#171c28] px-5 py-2.5 text-sm font-medium text-sky-300"
              >
                Complete &amp; Log
              </button>
              <button
                type="button"
                onClick={() => setOverlayOpen(false)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-700 bg-[#11151e] px-4 py-2.5 text-sm font-medium text-slate-200"
              >
                <Minimize2 className="h-4 w-4" aria-hidden="true" />
                <span>Exit Focus</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
