import { useEffect, useMemo, useRef, useState } from 'react';
import { MotionConfig, motion } from 'motion/react';
import { Download, Moon, Sparkles, Sun, Trash2, Upload } from 'lucide-react';
import type {
  AppState,
  ExamItem,
  StudySession,
  TabId,
  ThemeMode,
  TimerMode,
  TimerState,
  TodayPlanMinutes,
} from './types/study';
import {
  computeAnalytics,
  generateCoachReply,
  getAllKnownSubjects,
} from './utils/analytics';
import { getTodayIso } from './utils/dateUtils';
import {
  createDemoState,
  createInitialState,
  loadStateFromStorage,
  loadThemePreference,
  loadUiPreferences,
  sanitizeLoadedState,
  saveStateToStorage,
  saveThemePreference,
  saveUiPreferences,
  triggerTextDownload,
} from './utils/storage';
import { Header } from './components/Header';
import { ToastBar } from './components/ToastBar';
import { OverviewTab } from './components/OverviewTab';
import { SessionsTab } from './components/SessionsTab';
import { FocusStudioTab } from './components/FocusStudioTab';
import { PlannerTab } from './components/PlannerTab';
import { InsightsTab } from './components/InsightsTab';

function playCompletionChime() {
  try {
    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtor) return;
    const ctx = new AudioCtor();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(528, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.55);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.6);
  } catch {
    // Ignore autoplay blocks
  }
}

export default function App() {
  const [state, setState] = useState<AppState>(() => loadStateFromStorage());
  const [theme, setTheme] = useState<ThemeMode>(() => loadThemePreference());
  const initialUiPrefs = useMemo(() => loadUiPreferences(), []);
  const [activeTab, setActiveTab] = useState<TabId>(initialUiPrefs.activeTab);
  const [chartScope, setChartScope] = useState<'week' | 'all'>(
    initialUiPrefs.chartScope
  );
  const [todayPlanMinutes, setTodayPlanMinutes] = useState<TodayPlanMinutes>(
    initialUiPrefs.todayPlanMinutes
  );
  const [focusTopicSignal, setFocusTopicSignal] = useState(0);
  const [toast, setToast] = useState<{ message: string; canUndo: boolean } | null>(
    null
  );
  const [lastDeleted, setLastDeleted] = useState<StudySession | null>(null);
  const [resetArmed, setResetArmed] = useState(false);

  const importInputRef = useRef<HTMLInputElement>(null);
  const resetTimerRef = useRef<number | null>(null);

  // Persist every state change immediately to localStorage
  useEffect(() => {
    saveStateToStorage(state);
  }, [state]);

  // Persist UI state (active tab, chart timeframe, Today's Plan budget) so refreshing never resets your screen on desktop or mobile
  useEffect(() => {
    saveUiPreferences({ activeTab, chartScope, todayPlanMinutes });
  }, [activeTab, chartScope, todayPlanMinutes]);

  // Extra mobile-safe flush when tab is refreshed, closed, or backgrounded
  useEffect(() => {
    const flush = () => {
      saveStateToStorage(state);
      saveThemePreference(theme);
      saveUiPreferences({ activeTab, chartScope, todayPlanMinutes });
    };
    window.addEventListener('pagehide', flush);
    window.addEventListener('beforeunload', flush);
    return () => {
      window.removeEventListener('pagehide', flush);
      window.removeEventListener('beforeunload', flush);
    };
  }, [state, theme, activeTab, chartScope, todayPlanMinutes]);

  // Apply and persist Light/Dark mode preference
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.style.colorScheme = theme;
    saveThemePreference(theme);
  }, [theme]);

  // Clear armed reset after 4 seconds
  useEffect(() => {
    if (!resetArmed) return;
    resetTimerRef.current = window.setTimeout(() => setResetArmed(false), 4000);
    return () => {
      if (resetTimerRef.current) window.clearTimeout(resetTimerRef.current);
    };
  }, [resetArmed]);

  // Pomodoro tick interval
  useEffect(() => {
    if (!state.timer.isRunning) return;
    const intervalId = window.setInterval(() => {
      setState((prev) => {
        if (!prev.timer.isRunning) return prev;
        const now = Date.now();
        const elapsed = prev.timer.lastTickMs
          ? Math.max(1, Math.floor((now - prev.timer.lastTickMs) / 1000))
          : 1;
        const nextRemaining = Math.max(0, prev.timer.remainingSec - elapsed);

        if (nextRemaining > 0) {
          return {
            ...prev,
            timer: {
              ...prev.timer,
              remainingSec: nextRemaining,
              lastTickMs: now,
            },
          };
        }

        // Completed countdown
        playCompletionChime();
        const isFocus =
          prev.timer.mode === 'focus' || prev.timer.mode === 'focus50';
        if (!isFocus) {
          setToast({
            message: 'Break complete. Ready for your next focus sprint.',
            canUndo: false,
          });
          return {
            ...prev,
            timer: {
              ...prev.timer,
              remainingSec: prev.timer.durationSec,
              isRunning: false,
              lastTickMs: null,
            },
          };
        }

        const loggedMins = Math.max(1, Math.round(prev.timer.durationSec / 60));
        const newSession: StudySession = {
          id: `pomo-${Date.now()}`,
          date: getTodayIso(),
          subject: prev.timer.subject || 'Mathematics',
          topic: prev.timer.topic.trim() || 'Focus Sprint',
          minutes: loggedMins,
          confidence: prev.timer.confidence || 3,
          notes: 'Completed via Focus Studio Pomodoro timer.',
          createdAt: Date.now(),
        };
        setToast({
          message: `Focus sprint complete: logged ${newSession.subject} · ${loggedMins}m.`,
          canUndo: false,
        });
        return {
          ...prev,
          sessions: [...prev.sessions, newSession],
          timer: {
            ...prev.timer,
            remainingSec: prev.timer.durationSec,
            isRunning: false,
            lastTickMs: null,
            completedPomodoros: prev.timer.completedPomodoros + 1,
          },
        };
      });
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [state.timer.isRunning]);

  const stats = useMemo(() => computeAnalytics(state), [state]);
  const knownSubjects = useMemo(() => getAllKnownSubjects(state), [state]);

  const showToast = (message: string, canUndo = false) => {
    setToast({ message, canUndo });
  };

  const handleQuickLog = () => {
    setActiveTab('sessions');
    setFocusTopicSignal((n) => n + 1);
  };

  const handleSaveSession = (
    payload: Omit<StudySession, 'id' | 'createdAt'>,
    editId?: string
  ) => {
    setState((prev) => {
      if (editId) {
        const updated = prev.sessions.map((s) =>
          s.id === editId ? { ...s, ...payload } : s
        );
        return { ...prev, sessions: updated };
      }
      const created: StudySession = {
        ...payload,
        id: `sess-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        createdAt: Date.now(),
      };
      return { ...prev, sessions: [...prev.sessions, created] };
    });

    showToast(
      editId
        ? `Updated ${payload.subject} (${payload.minutes}m).`
        : `Logged ${payload.subject} · ${payload.minutes}m.`
    );
  };

  const handleDeleteSession = (id: string) => {
    const target = state.sessions.find((s) => s.id === id);
    if (!target) return;
    setLastDeleted(target);
    setState((prev) => ({
      ...prev,
      sessions: prev.sessions.filter((s) => s.id !== id),
    }));
    showToast(`Deleted "${target.subject} · ${target.topic}".`, true);
  };

  const handleUndoDelete = () => {
    if (!lastDeleted) return;
    const restored = lastDeleted;
    setLastDeleted(null);
    setState((prev) => ({
      ...prev,
      sessions: [...prev.sessions, restored],
    }));
    showToast(`Restored "${restored.subject} · ${restored.topic}".`);
  };

  const handleUpdateGoal = (hours: number, days?: number) => {
    setState((prev) => ({
      ...prev,
      weeklyGoalHours: hours,
      plannedStudyDays: days ?? prev.plannedStudyDays,
    }));
  };

  const handleAddExam = (exam: Omit<ExamItem, 'id'>) => {
    const item: ExamItem = {
      ...exam,
      id: `exam-${Date.now()}`,
    };
    setState((prev) => ({ ...prev, exams: [...prev.exams, item] }));
    showToast(`Added exam: ${exam.subject} — ${exam.title}.`);
  };

  const handleDeleteExam = (id: string) => {
    setState((prev) => ({
      ...prev,
      exams: prev.exams.filter((e) => e.id !== id),
    }));
    showToast('Removed exam from countdown.');
  };

  const handleSetTimerMode = (mode: TimerMode, minutes: number) => {
    setState((prev) => ({
      ...prev,
      timer: {
        ...prev.timer,
        mode,
        durationSec: minutes * 60,
        remainingSec: minutes * 60,
        isRunning: false,
        lastTickMs: null,
      },
    }));
  };

  const handleToggleTimerRunning = () => {
    setState((prev) => {
      if (prev.timer.isRunning) {
        return {
          ...prev,
          timer: { ...prev.timer, isRunning: false, lastTickMs: null },
        };
      }
      return {
        ...prev,
        timer: {
          ...prev.timer,
          remainingSec:
            prev.timer.remainingSec <= 0
              ? prev.timer.durationSec
              : prev.timer.remainingSec,
          isRunning: true,
          lastTickMs: Date.now(),
        },
      };
    });
  };

  const handleResetTimer = () => {
    setState((prev) => ({
      ...prev,
      timer: {
        ...prev.timer,
        remainingSec: prev.timer.durationSec,
        isRunning: false,
        lastTickMs: null,
      },
    }));
  };

  const handleCompleteAndLogTimer = () => {
    const isFocus =
      state.timer.mode === 'focus' || state.timer.mode === 'focus50';
    if (!isFocus) {
      handleResetTimer();
      showToast('Break timer reset.');
      return;
    }

    const elapsedSec = state.timer.durationSec - state.timer.remainingSec;
    const loggedMins =
      elapsedSec >= 60
        ? Math.round(elapsedSec / 60)
        : Math.round(state.timer.durationSec / 60);

    const newSess: StudySession = {
      id: `pomo-${Date.now()}`,
      date: getTodayIso(),
      subject: state.timer.subject || 'Mathematics',
      topic: state.timer.topic.trim() || 'Focus Sprint',
      minutes: Math.max(1, loggedMins),
      confidence: state.timer.confidence || 3,
      notes: 'Logged from Focus Studio Pomodoro timer.',
      createdAt: Date.now(),
    };

    setState((prev) => ({
      ...prev,
      sessions: [...prev.sessions, newSess],
      timer: {
        ...prev.timer,
        remainingSec: prev.timer.durationSec,
        isRunning: false,
        lastTickMs: null,
        completedPomodoros: prev.timer.completedPomodoros + 1,
      },
    }));
    showToast(`Pomodoro logged: ${newSess.subject} · ${newSess.minutes}m.`);
  };

  const handleUpdateTimerMeta = (patch: Partial<TimerState>) => {
    setState((prev) => ({
      ...prev,
      timer: { ...prev.timer, ...patch },
    }));
  };

  const handleStartSprint = (
    subject: string,
    topic: string,
    minutes: number = 25
  ) => {
    const safeMinutes = Math.max(5, Math.min(90, Math.round(minutes)));
    const nextMode: TimerMode = safeMinutes >= 45 ? 'focus50' : 'focus';
    setState((prev) => ({
      ...prev,
      timer: {
        ...prev.timer,
        mode: nextMode,
        durationSec: safeMinutes * 60,
        remainingSec: safeMinutes * 60,
        isRunning: false,
        lastTickMs: null,
        subject,
        topic,
      },
    }));
    setActiveTab('focus');
    window.scrollTo({ top: 0, behavior: 'auto' });
    showToast(`Loaded "${subject} · ${topic}" (${safeMinutes}m) into Focus Studio.`);
  };

  const handleToggleTheme = () => {
    setTheme((prev) => {
      const next: ThemeMode = prev === 'dark' ? 'light' : 'dark';
      showToast(`Switched to ${next === 'light' ? 'Light' : 'Dark'} mode (saved locally).`);
      return next;
    });
  };

  const handleAskCoach = (prompt: string) => {
    const reply = generateCoachReply(prompt, state, stats);
    const now = Date.now();
    setState((prev) => ({
      ...prev,
      coachMessages: [
        ...prev.coachMessages,
        { id: `u-${now}`, role: 'user' as const, text: prompt, timestamp: now },
        { id: `b-${now + 1}`, role: 'bot' as const, text: reply, timestamp: now + 1 },
      ].slice(-24),
    }));
  };

  const handleLoadDemo = () => {
    const demo = createDemoState();
    setState(demo);
    setLastDeleted(null);
    showToast('Loaded fictional 14-day study dataset (saved locally).');
  };

  const handleExportJson = () => {
    triggerTextDownload(
      JSON.stringify(state, null, 2),
      `flowstate-backup-${getTodayIso()}.json`,
      'application/json;charset=utf-8'
    );
    showToast('Backup JSON downloaded.');
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        const sanitized = sanitizeLoadedState(parsed);
        setState(sanitized);
        showToast(
          `Imported ${sanitized.sessions.length} sessions and ${sanitized.exams.length} exams.`
        );
      } catch {
        showToast('Could not import file — please select a valid FlowState JSON backup.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleResetAll = () => {
    if (!resetArmed) {
      setResetArmed(true);
      return;
    }
    setResetArmed(false);
    setLastDeleted(null);
    setState(createInitialState());
    showToast('All local FlowState data cleared.');
  };

  const handleSelectTab = (tab: TabId) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[var(--fs-bg)] pb-20 text-[var(--fs-text)] transition-colors duration-200 md:pb-12">
        <Header
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          onQuickLog={handleQuickLog}
        />

        <main className="mx-auto flex max-w-6xl flex-col gap-6 px-4 pt-6 sm:px-6 lg:px-8">
          {/* Workspace Metadata & Data Utilities Strip (unboxed, clean, below top bar) */}
          <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-[var(--fs-border)] pb-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--fs-text-muted)] tabular-nums">
              <span className="font-semibold text-[var(--fs-text)]">
                Level {stats.level}
              </span>
              <span aria-hidden="true">·</span>
              <span>{stats.xp} XP</span>
              <span aria-hidden="true">·</span>
              <span>{stats.currentStreak}d streak</span>
              <span aria-hidden="true">·</span>
              <span>Saved locally</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleToggleTheme}
                aria-label={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} mode`}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface)] px-3 text-xs font-medium text-[var(--fs-text)] whitespace-nowrap transition-colors hover:border-[var(--fs-border-strong)]"
              >
                {theme === 'dark' ? (
                  <>
                    <Sun className="h-3.5 w-3.5 text-[var(--fs-warning)]" aria-hidden="true" />
                    <span>Light Mode</span>
                  </>
                ) : (
                  <>
                    <Moon className="h-3.5 w-3.5 text-[var(--fs-secondary)]" aria-hidden="true" />
                    <span>Dark Mode</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleLoadDemo}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface)] px-3 text-xs font-medium text-[var(--fs-text)] whitespace-nowrap transition-colors hover:border-[var(--fs-border-strong)]"
              >
                <Sparkles className="h-3.5 w-3.5 text-[var(--fs-accent-text)]" aria-hidden="true" />
                <span>Demo Data</span>
              </button>

              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface)] px-3 text-xs font-medium text-[var(--fs-text-muted)] whitespace-nowrap transition-colors hover:border-[var(--fs-border-strong)] hover:text-[var(--fs-text)]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Backup</span>
              </button>

              <input
                ref={importInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleImportJson}
                className="hidden"
                aria-label="Import FlowState JSON backup"
              />
              <button
                type="button"
                onClick={() => importInputRef.current?.click()}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface)] px-3 text-xs font-medium text-[var(--fs-text-muted)] whitespace-nowrap transition-colors hover:border-[var(--fs-border-strong)] hover:text-[var(--fs-text)]"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Import</span>
              </button>

              <button
                type="button"
                onClick={handleResetAll}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 text-xs font-medium whitespace-nowrap transition-colors ${
                  resetArmed
                    ? 'border-[var(--fs-danger)] bg-[var(--fs-danger-soft)] text-[var(--fs-danger)]'
                    : 'border-[var(--fs-border)] bg-[var(--fs-surface)] text-[var(--fs-text-muted)] hover:border-[var(--fs-danger)]/50 hover:text-[var(--fs-danger)]'
                }`}
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{resetArmed ? 'Confirm Reset' : 'Reset'}</span>
              </button>
            </div>
          </div>

          <ToastBar
            message={toast?.message || null}
            canUndo={Boolean(toast?.canUndo && lastDeleted)}
            onUndo={handleUndoDelete}
            onDismiss={() => setToast(null)}
          />

          <motion.div
            key={activeTab}
            initial={{ opacity: 0.92, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          >
            {activeTab === 'overview' && (
              <OverviewTab
                state={state}
                stats={stats}
                hasSessions={state.sessions.length > 0}
                weeklyGoalHours={state.weeklyGoalHours}
                chartScope={chartScope}
                onChartScopeChange={setChartScope}
                todayPlanMinutes={todayPlanMinutes}
                onTodayPlanMinutesChange={setTodayPlanMinutes}
                onUpdateWeeklyGoal={(h) => handleUpdateGoal(h)}
                onQuickLog={handleQuickLog}
                onLoadDemo={handleLoadDemo}
                onStartSprint={handleStartSprint}
              />
            )}

            {activeTab === 'sessions' && (
              <SessionsTab
                sessions={state.sessions}
                knownSubjects={knownSubjects}
                focusTopicSignal={focusTopicSignal}
                onSaveSession={handleSaveSession}
                onDeleteSession={handleDeleteSession}
              />
            )}

            {activeTab === 'focus' && (
              <FocusStudioTab
                timer={state.timer}
                knownSubjects={knownSubjects}
                onSetMode={handleSetTimerMode}
                onToggleRunning={handleToggleTimerRunning}
                onReset={handleResetTimer}
                onCompleteAndLog={handleCompleteAndLogTimer}
                onUpdateMeta={handleUpdateTimerMeta}
              />
            )}

            {activeTab === 'planner' && (
              <PlannerTab
                stats={stats}
                exams={state.exams}
                knownSubjects={knownSubjects}
                weeklyGoalHours={state.weeklyGoalHours}
                plannedStudyDays={state.plannedStudyDays}
                onUpdateGoal={handleUpdateGoal}
                onAddExam={handleAddExam}
                onDeleteExam={handleDeleteExam}
                onLaunchFocus={handleStartSprint}
              />
            )}

            {activeTab === 'insights' && (
              <InsightsTab
                state={state}
                stats={stats}
                onAskCoach={handleAskCoach}
                onToast={(msg) => showToast(msg)}
              />
            )}
          </motion.div>
        </main>
      </div>
    </MotionConfig>
  );
}
