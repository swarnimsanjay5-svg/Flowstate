import type {
  AppState,
  StudySession,
  ExamItem,
  CoachMessage,
  TabId,
  ThemeMode,
  TodayPlanMinutes,
  UiPreferences,
} from '../types/study';
import { getTodayIso, isValidIsoDate, shiftIsoDate } from './dateUtils';

export const STORAGE_KEY = 'flowstate_study_planner_v1';
export const THEME_STORAGE_KEY = 'flowstate_theme_v1';
export const UI_PREFS_STORAGE_KEY = 'flowstate_ui_prefs_v1';

export function createInitialState(): AppState {
  return {
    version: 1,
    sessions: [],
    exams: [],
    weeklyGoalHours: 10,
    plannedStudyDays: 7,
    timer: {
      mode: 'focus',
      durationSec: 1500,
      remainingSec: 1500,
      isRunning: false,
      lastTickMs: null,
      subject: 'Mathematics',
      topic: 'Active Revision',
      confidence: 3,
      envStyle: 'obsidian',
      completedPomodoros: 0,
    },
    coachMessages: [],
  };
}

export function createDemoState(todayIso: string = getTodayIso()): AppState {
  const now = Date.now();
  return {
    version: 1,
    weeklyGoalHours: 10,
    plannedStudyDays: 6,
    sessions: [
      {
        id: 'demo-1',
        date: shiftIsoDate(todayIso, 0),
        subject: 'Mathematics',
        topic: 'Algebra — Quadratic Inequalities',
        minutes: 50,
        confidence: 4,
        notes: 'Completed 12 timed practice problems cleanly.',
        createdAt: now - 100_000,
      },
      {
        id: 'demo-2',
        date: shiftIsoDate(todayIso, -1),
        subject: 'Computing',
        topic: 'Binary Search & Recursion',
        minutes: 45,
        confidence: 5,
        notes: 'Traced recursion stack frames on paper.',
        createdAt: now - 200_000,
      },
      {
        id: 'demo-3',
        date: shiftIsoDate(todayIso, -1),
        subject: 'English',
        topic: 'Unseen Poetry Comparison',
        minutes: 35,
        confidence: 3,
        notes: 'Need sharper structural terminology in essays.',
        createdAt: now - 300_000,
      },
      {
        id: 'demo-4',
        date: shiftIsoDate(todayIso, -2),
        subject: 'Mathematics',
        topic: 'Trigonometric Identities',
        minutes: 40,
        confidence: 3,
        notes: 'Revisit double-angle proofs next sprint.',
        createdAt: now - 400_000,
      },
      {
        id: 'demo-5',
        date: shiftIsoDate(todayIso, -4),
        subject: 'Science',
        topic: 'Organic Chemistry — Alkenes',
        minutes: 30,
        confidence: 2,
        notes: 'Struggled with addition polymerisation equations.',
        createdAt: now - 500_000,
      },
      {
        id: 'demo-6',
        date: shiftIsoDate(todayIso, -5),
        subject: 'History',
        topic: 'Treaty of Versailles Causes',
        minutes: 40,
        confidence: 4,
        notes: 'Built timeline mind-map and key dates.',
        createdAt: now - 600_000,
      },
      {
        id: 'demo-7',
        date: shiftIsoDate(todayIso, -8),
        subject: 'Science',
        topic: 'Electromagnetic Induction',
        minutes: 35,
        confidence: 2,
        notes: 'Fleming left-hand vs right-hand rule confusion.',
        createdAt: now - 700_000,
      },
      {
        id: 'demo-8',
        date: shiftIsoDate(todayIso, -9),
        subject: 'Mathematics',
        topic: 'Differentiation Rules',
        minutes: 55,
        confidence: 3,
        notes: 'Chain rule and product rule problem set.',
        createdAt: now - 800_000,
      },
      {
        id: 'demo-9',
        date: shiftIsoDate(todayIso, -11),
        subject: 'Computing',
        topic: 'SQL Normalisation (1NF–3NF)',
        minutes: 40,
        confidence: 4,
        notes: 'Solved three database schema exercises.',
        createdAt: now - 900_000,
      },
      {
        id: 'demo-10',
        date: shiftIsoDate(todayIso, -12),
        subject: 'English',
        topic: 'Macbeth Act 3 Analysis',
        minutes: 30,
        confidence: 2,
        notes: 'Compiled eight key analytical quotations.',
        createdAt: now - 1_000_000,
      },
      {
        id: 'demo-11',
        date: shiftIsoDate(todayIso, -16),
        subject: 'History',
        topic: 'Industrial Revolution Sources',
        minutes: 45,
        confidence: 4,
        notes: 'Practised evaluating primary source reliability.',
        createdAt: now - 1_100_000,
      },
    ],
    exams: [
      {
        id: 'exam-1',
        subject: 'Science',
        title: 'Mock Chemistry & Physics Paper',
        date: shiftIsoDate(todayIso, 9),
      },
      {
        id: 'exam-2',
        subject: 'Mathematics',
        title: 'Pure Maths Assessment',
        date: shiftIsoDate(todayIso, 18),
      },
    ],
    timer: {
      mode: 'focus',
      durationSec: 1500,
      remainingSec: 1500,
      isRunning: false,
      lastTickMs: null,
      subject: 'Science',
      topic: 'Organic Chemistry — Alkenes',
      confidence: 3,
      envStyle: 'obsidian',
      completedPomodoros: 4,
    },
    coachMessages: [
      {
        id: 'coach-demo-welcome',
        role: 'bot',
        text: 'Sample 14-day study dataset loaded (11 fictional sessions across 5 subjects). Notice Science has been inactive for 4 days with low confidence — ask "What should I study next?" to see your action plan.',
        timestamp: now,
      },
    ],
  };
}

export function sanitizeLoadedState(raw: unknown): AppState {
  const fallback = createInitialState();
  if (!raw || typeof raw !== 'object') return fallback;
  const obj = raw as Partial<AppState>;

  const sessions: StudySession[] = Array.isArray(obj.sessions)
    ? obj.sessions
        .filter(
          (s): s is StudySession =>
            Boolean(s) &&
            typeof s.id === 'string' &&
            typeof s.date === 'string' &&
            isValidIsoDate(s.date) &&
            typeof s.subject === 'string' &&
            s.subject.trim().length > 0 &&
            typeof s.minutes === 'number' &&
            Number.isFinite(s.minutes) &&
            s.minutes > 0 &&
            typeof s.confidence === 'number' &&
            s.confidence >= 1 &&
            s.confidence <= 5
        )
        .map((s) => ({
          id: s.id,
          date: s.date,
          subject: s.subject.trim(),
          topic: typeof s.topic === 'string' ? s.topic.trim() : 'General study',
          minutes: Math.round(s.minutes),
          confidence: Math.round(s.confidence),
          notes: typeof s.notes === 'string' ? s.notes : '',
          createdAt: typeof s.createdAt === 'number' ? s.createdAt : Date.now(),
        }))
    : [];

  const exams: ExamItem[] = Array.isArray(obj.exams)
    ? obj.exams
        .filter(
          (e): e is ExamItem =>
            Boolean(e) &&
            typeof e.id === 'string' &&
            typeof e.subject === 'string' &&
            typeof e.title === 'string' &&
            typeof e.date === 'string' &&
            isValidIsoDate(e.date)
        )
        .map((e) => ({
          id: e.id,
          subject: e.subject.trim(),
          title: e.title.trim(),
          date: e.date,
        }))
    : [];

  const weeklyGoalHours =
    typeof obj.weeklyGoalHours === 'number' &&
    Number.isFinite(obj.weeklyGoalHours) &&
    obj.weeklyGoalHours >= 1 &&
    obj.weeklyGoalHours <= 80
      ? obj.weeklyGoalHours
      : fallback.weeklyGoalHours;

  const plannedStudyDays =
    typeof obj.plannedStudyDays === 'number' &&
    obj.plannedStudyDays >= 1 &&
    obj.plannedStudyDays <= 7
      ? Math.round(obj.plannedStudyDays)
      : fallback.plannedStudyDays;

  const timer =
    obj.timer && typeof obj.timer === 'object'
      ? {
          ...fallback.timer,
          ...obj.timer,
        }
      : fallback.timer;

  // Catch up elapsed time if the timer was running before page refresh
  if (timer.isRunning && typeof timer.lastTickMs === 'number') {
    const elapsedSec = Math.max(0, Math.floor((Date.now() - timer.lastTickMs) / 1000));
    timer.remainingSec = Math.max(0, timer.remainingSec - elapsedSec);
    timer.lastTickMs = Date.now();
    if (timer.remainingSec === 0) {
      timer.isRunning = false;
      timer.lastTickMs = null;
    }
  }

  const coachMessages: CoachMessage[] = Array.isArray(obj.coachMessages)
    ? obj.coachMessages
        .filter(
          (m): m is CoachMessage =>
            Boolean(m) &&
            (m.role === 'user' || m.role === 'bot') &&
            typeof m.text === 'string'
        )
        .map((m, i) => ({
          id: typeof m.id === 'string' ? m.id : `msg-${i}-${Date.now()}`,
          role: m.role,
          text: m.text,
          timestamp: typeof m.timestamp === 'number' ? m.timestamp : Date.now(),
        }))
    : [];

  return {
    version: 1,
    sessions,
    exams,
    weeklyGoalHours,
    plannedStudyDays,
    timer,
    coachMessages,
  };
}

export function loadStateFromStorage(storage?: Pick<Storage, 'getItem'>): AppState {
  try {
    const store = storage || (typeof window !== 'undefined' ? window.localStorage : undefined);
    if (!store) return createInitialState();
    const raw = store.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    return sanitizeLoadedState(JSON.parse(raw));
  } catch {
    return createInitialState();
  }
}

export function saveStateToStorage(
  state: AppState,
  storage?: Pick<Storage, 'setItem'>
): boolean {
  try {
    const store = storage || (typeof window !== 'undefined' ? window.localStorage : undefined);
    if (!store) return false;
    store.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function triggerTextDownload(
  content: string,
  filename: string,
  mimeType: string = 'text/plain;charset=utf-8'
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function loadThemePreference(storage?: Pick<Storage, 'getItem'>): ThemeMode {
  try {
    const store =
      storage || (typeof window !== 'undefined' ? window.localStorage : undefined);
    const saved = store?.getItem(THEME_STORAGE_KEY);
    return saved === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export function saveThemePreference(
  theme: ThemeMode,
  storage?: Pick<Storage, 'setItem'>
): boolean {
  try {
    const store =
      storage || (typeof window !== 'undefined' ? window.localStorage : undefined);
    if (!store) return false;
    store.setItem(THEME_STORAGE_KEY, theme);
    return true;
  } catch {
    return false;
  }
}

const VALID_TABS: readonly TabId[] = [
  'overview',
  'sessions',
  'focus',
  'planner',
  'insights',
];
const VALID_PLAN_MINUTES: readonly TodayPlanMinutes[] = [45, 60, 90, 120];

export function createDefaultUiPreferences(): UiPreferences {
  return {
    activeTab: 'overview',
    chartScope: 'week',
    todayPlanMinutes: 60,
  };
}

export function loadUiPreferences(
  storage?: Pick<Storage, 'getItem'>
): UiPreferences {
  const defaults = createDefaultUiPreferences();
  try {
    const store =
      storage || (typeof window !== 'undefined' ? window.localStorage : undefined);
    const raw = store?.getItem(UI_PREFS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<UiPreferences>;
    return {
      activeTab: VALID_TABS.includes(parsed.activeTab as TabId)
        ? (parsed.activeTab as TabId)
        : defaults.activeTab,
      chartScope: parsed.chartScope === 'all' ? 'all' : 'week',
      todayPlanMinutes: VALID_PLAN_MINUTES.includes(
        parsed.todayPlanMinutes as TodayPlanMinutes
      )
        ? (parsed.todayPlanMinutes as TodayPlanMinutes)
        : defaults.todayPlanMinutes,
    };
  } catch {
    return defaults;
  }
}

export function saveUiPreferences(
  prefs: UiPreferences,
  storage?: Pick<Storage, 'setItem'>
): boolean {
  try {
    const store =
      storage || (typeof window !== 'undefined' ? window.localStorage : undefined);
    if (!store) return false;
    store.setItem(UI_PREFS_STORAGE_KEY, JSON.stringify(prefs));
    return true;
  } catch {
    return false;
  }
}


