export type TabId = 'overview' | 'sessions' | 'focus' | 'planner' | 'insights';

export type TimerMode = 'focus' | 'focus50' | 'short' | 'long';

export type FocusBackdrop = 'obsidian' | 'mist' | 'aurora';

export interface StudySession {
  id: string;
  date: string; // YYYY-MM-DD
  subject: string;
  topic: string;
  minutes: number;
  confidence: number; // 1 to 5
  notes: string;
  createdAt: number;
}

export interface ExamItem {
  id: string;
  subject: string;
  title: string;
  date: string; // YYYY-MM-DD
}

export interface TimerState {
  mode: TimerMode;
  durationSec: number;
  remainingSec: number;
  isRunning: boolean;
  lastTickMs: number | null;
  subject: string;
  topic: string;
  confidence: number;
  envStyle: FocusBackdrop;
  completedPomodoros: number;
}

export interface CoachMessage {
  id: string;
  role: 'user' | 'bot';
  text: string;
  timestamp: number;
}

export interface AppState {
  version: number;
  sessions: StudySession[];
  exams: ExamItem[];
  weeklyGoalHours: number;
  plannedStudyDays: number;
  timer: TimerState;
  coachMessages: CoachMessage[];
}

export type ThemeMode = 'dark' | 'light';

export type TodayPlanMinutes = 45 | 60 | 90 | 120;

export interface UiPreferences {
  activeTab: TabId;
  chartScope: 'week' | 'all';
  todayPlanMinutes: TodayPlanMinutes;
}

export type HealthStatus = 'healthy' | 'warning' | 'critical';

export interface SubjectMetric {
  subject: string;
  totalMinutes: number;
  weekMinutes: number;
  sessionsCount: number;
  avgConfidence: number;
  firstConfidence: number;
  latestConfidence: number;
  confidenceDelta: number;
  confidenceHistory: number[];
  lastDate: string;
  daysSinceLast: number;
  activeDaysCount: number;
  status: HealthStatus;
  statusLabel: string;
}

export interface TodayPlanBlock {
  id: string;
  kind: 'study' | 'break';
  subject: string;
  topic: string;
  minutes: number;
  reason: string;
}

export interface HeatmapDay {
  date: string;
  dayNum: number;
  weekdayShort: string;
  minutes: number;
  isToday: boolean;
}

export interface RadarItem {
  subject: string;
  topic: string;
  avgConfidence: number;
  daysAgo: number;
  revisions: number;
  score: number;
  tier: 'High' | 'Medium' | 'Low';
  action: string;
}

export type AlertTone = 'warning' | 'critical' | 'positive' | 'info';

export interface SmartAlert {
  id: string;
  tone: AlertTone;
  label: string;
  title: string;
  meta: string;
}

export interface WeekOverWeekInsight {
  pctDelta: number;
  prevHours: number;
  currHours: number;
}

export interface AnalyticsSummary {
  today: string;
  weekStart: string;
  weekSessions: StudySession[];
  prevWeekSessions: StudySession[];
  weekMinutes: number;
  weekHours: number;
  goalHours: number;
  goalPct: number;
  hoursShort: number;
  subjectList: SubjectMetric[];
  weakestSubject: SubjectMetric | null;
  currentStreak: number;
  bestStreak: number;
  heatmapDays: HeatmapDay[];
  active28: number;
  consistency28Pct: number;
  wowInsight: WeekOverWeekInsight | null;
  radarItems: RadarItem[];
  alerts: SmartAlert[];
  xp: number;
  level: number;
  levelProgressPct: number;
}

export interface SessionFormInput {
  date: string;
  subject: string;
  customSubject?: string;
  topic: string;
  minutes: string | number;
  confidence: number;
  notes: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
  firstError: string;
}
