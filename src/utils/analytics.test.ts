import test from 'node:test';
import assert from 'node:assert/strict';
import { isValidIsoDate, shiftIsoDate, diffDays } from './dateUtils';
import { validateSessionInput, validateExamInput } from './validation';
import {
  buildTodayStudyPlan,
  computeAnalytics,
  filterSessions,
  generateCoachReply,
} from './analytics';
import {
  createDemoState,
  createInitialState,
  loadStateFromStorage,
  loadThemePreference,
  loadUiPreferences,
  saveStateToStorage,
  saveThemePreference,
  saveUiPreferences,
} from './storage';

const FIXED_TODAY = '2026-12-09';

test('dateUtils strictly validates real calendar dates and rejects impossible dates', () => {
  assert.equal(isValidIsoDate('2026-12-09'), true);
  assert.equal(isValidIsoDate('2024-02-29'), true); // leap year
  assert.equal(isValidIsoDate('2026-02-29'), false); // non-leap year
  assert.equal(isValidIsoDate('2026-02-30'), false);
  assert.equal(isValidIsoDate('2026-04-31'), false);
  assert.equal(isValidIsoDate('not-a-date'), false);
  assert.equal(diffDays('2026-12-05', '2026-12-09'), 4);
});

test('F1 validation rejects blank fields, negative/zero minutes, impossible or future dates', () => {
  const blankMins = validateSessionInput(
    {
      date: FIXED_TODAY,
      subject: 'Mathematics',
      topic: 'Algebra',
      minutes: '',
      confidence: 3,
      notes: '',
    },
    FIXED_TODAY
  );
  assert.equal(blankMins.valid, false);
  assert.ok(blankMins.errors.minutes);

  const negativeMins = validateSessionInput(
    {
      date: FIXED_TODAY,
      subject: 'Mathematics',
      topic: 'Algebra',
      minutes: -15,
      confidence: 3,
      notes: '',
    },
    FIXED_TODAY
  );
  assert.equal(negativeMins.valid, false);

  const futureDate = validateSessionInput(
    {
      date: shiftIsoDate(FIXED_TODAY, 1),
      subject: 'Science',
      topic: 'Optics',
      minutes: 45,
      confidence: 4,
      notes: '',
    },
    FIXED_TODAY
  );
  assert.equal(futureDate.valid, false);
  assert.ok(futureDate.errors.date);

  const impossibleDate = validateSessionInput(
    {
      date: '2026-02-30',
      subject: 'Science',
      topic: 'Optics',
      minutes: 45,
      confidence: 4,
      notes: '',
    },
    FIXED_TODAY
  );
  assert.equal(impossibleDate.valid, false);

  const validEntry = validateSessionInput(
    {
      date: FIXED_TODAY,
      subject: 'Mathematics',
      topic: 'Algebra',
      minutes: 45,
      confidence: 3,
      notes: '',
    },
    FIXED_TODAY
  );
  assert.equal(validEntry.valid, true);
});

test('Exam validation rejects past dates and empty titles', () => {
  assert.equal(
    validateExamInput('Science', '', shiftIsoDate(FIXED_TODAY, 5), FIXED_TODAY).valid,
    false
  );
  assert.equal(
    validateExamInput('Science', 'Mock', shiftIsoDate(FIXED_TODAY, -1), FIXED_TODAY)
      .valid,
    false
  );
  assert.equal(
    validateExamInput('Science', 'Mock', shiftIsoDate(FIXED_TODAY, 5), FIXED_TODAY)
      .valid,
    true
  );
});

test('Last 7 days calculation strictly includes today and the 6 days before it', () => {
  const state = createInitialState();
  state.weeklyGoalHours = 10;
  state.sessions = [
    {
      id: 's1',
      date: FIXED_TODAY, // day 0 (included)
      subject: 'Mathematics',
      topic: 'Algebra',
      minutes: 120,
      confidence: 4,
      notes: '',
      createdAt: 3,
    },
    {
      id: 's2',
      date: shiftIsoDate(FIXED_TODAY, -6), // 6 days before today (included)
      subject: 'English',
      topic: 'Essay',
      minutes: 60,
      confidence: 3,
      notes: '',
      createdAt: 2,
    },
    {
      id: 's3',
      date: shiftIsoDate(FIXED_TODAY, -7), // 7 days before today (excluded from this week)
      subject: 'History',
      topic: 'Sources',
      minutes: 180,
      confidence: 5,
      notes: '',
      createdAt: 1,
    },
  ];

  const stats = computeAnalytics(state, FIXED_TODAY);
  assert.equal(stats.weekHours, 3);
  assert.equal(stats.goalPct, 30);
  assert.equal(stats.hoursShort, 7);
  assert.equal(stats.weakestSubject?.subject, 'English');
  assert.ok(
    stats.alerts.some((a) =>
      a.title.includes("You're 7 hours short of this week's target.")
    )
  );
});

test('F6 Science inactivity alert triggers at 3+ days and disappears when a recent Science session is added', () => {
  const state = createInitialState();
  state.sessions = [
    {
      id: 'sci-old',
      date: shiftIsoDate(FIXED_TODAY, -3),
      subject: 'Science',
      topic: 'Cells',
      minutes: 30,
      confidence: 2,
      notes: '',
      createdAt: 1,
    },
  ];

  const before = computeAnalytics(state, FIXED_TODAY);
  assert.ok(
    before.alerts.some(
      (a) => a.title === "You haven't studied Science for 3 days. Time to revise it!"
    )
  );

  // Add a Science session today
  state.sessions.push({
    id: 'sci-new',
    date: FIXED_TODAY,
    subject: 'Science',
    topic: 'Titration',
    minutes: 45,
    confidence: 4,
    notes: '',
    createdAt: 2,
  });

  const after = computeAnalytics(state, FIXED_TODAY);
  assert.equal(
    after.alerts.some((a) => a.title.includes("haven't studied Science")),
    false
  );
});

test('F2 & F4 sorting newest first and filtering by search, subject, and date range', () => {
  const demo = createDemoState(FIXED_TODAY);
  const allSorted = filterSessions(demo.sessions, {});
  assert.equal(allSorted[0].date, FIXED_TODAY);

  const scienceOnly = filterSessions(demo.sessions, { subject: 'Science' });
  assert.equal(scienceOnly.length, 2);
  assert.ok(scienceOnly.every((s) => s.subject === 'Science'));

  const searched = filterSessions(demo.sessions, { search: 'recursion' });
  assert.equal(searched.length, 1);
  assert.equal(searched[0].subject, 'Computing');
});

test('localStorage persistence round-trip retains sessions, goals, exams, and coach messages', () => {
  const memory = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => memory.get(k) ?? null,
    setItem: (k: string, v: string) => {
      memory.set(k, v);
    },
  };

  const demo = createDemoState(FIXED_TODAY);
  demo.weeklyGoalHours = 12.5;
  assert.equal(saveStateToStorage(demo, mockStorage), true);

  const restored = loadStateFromStorage(mockStorage);
  assert.equal(restored.sessions.length, demo.sessions.length);
  assert.equal(restored.exams.length, demo.exams.length);
  assert.equal(restored.weeklyGoalHours, 12.5);

  const stats = computeAnalytics(restored, FIXED_TODAY);
  const reply = generateCoachReply('What should I study next?', restored, stats);
  assert.ok(reply.length > 20);
});

test('Confidence growth tracker records chronological before-to-after deltas per subject', () => {
  const demo = createDemoState(FIXED_TODAY);
  const stats = computeAnalytics(demo, FIXED_TODAY);

  const math = stats.subjectList.find((m) => m.subject === 'Mathematics');
  assert.ok(math);
  assert.equal(math.firstConfidence, 3);
  assert.equal(math.latestConfidence, 4);
  assert.equal(math.confidenceDelta, 1);
  assert.deepEqual(math.confidenceHistory, [3, 3, 4]);

  const computing = stats.subjectList.find((m) => m.subject === 'Computing');
  assert.ok(computing);
  assert.equal(computing.firstConfidence, 4);
  assert.equal(computing.latestConfidence, 5);
  assert.equal(computing.confidenceDelta, 1);
});

test('Today Study Plan auto-builder builds timed sprints + breaks prioritizing neglected/exam subjects', () => {
  const demo = createDemoState(FIXED_TODAY);
  const stats = computeAnalytics(demo, FIXED_TODAY);

  for (const budget of [45, 60, 90, 120] as const) {
    const plan = buildTodayStudyPlan(demo, stats, budget);
    const total = plan.reduce((sum, b) => sum + b.minutes, 0);
    assert.equal(total, budget);
    assert.equal(plan[0].kind, 'study');
    assert.equal(plan[0].subject, 'Science');
    assert.ok(plan.some((b) => b.kind === 'break'));
  }

  // Empty state gracefully returns a starter plan
  const empty = createInitialState();
  const emptyStats = computeAnalytics(empty, FIXED_TODAY);
  const starter = buildTodayStudyPlan(empty, emptyStats, 60);
  assert.equal(starter.reduce((s, b) => s + b.minutes, 0), 60);
  assert.equal(starter[0].kind, 'study');
});

test('Light/Dark theme preference persists in localStorage and defaults to dark', () => {
  const memory = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => memory.get(k) ?? null,
    setItem: (k: string, v: string) => {
      memory.set(k, v);
    },
  };

  assert.equal(loadThemePreference(mockStorage), 'dark');
  assert.equal(saveThemePreference('light', mockStorage), true);
  assert.equal(loadThemePreference(mockStorage), 'light');
  assert.equal(saveThemePreference('dark', mockStorage), true);
  assert.equal(loadThemePreference(mockStorage), 'dark');
});

test('UI view preferences (active tab, chart timeframe, Today plan duration) survive page refreshes', () => {
  const memory = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => memory.get(k) ?? null,
    setItem: (k: string, v: string) => {
      memory.set(k, v);
    },
  };

  assert.deepEqual(loadUiPreferences(mockStorage), {
    activeTab: 'overview',
    chartScope: 'week',
    todayPlanMinutes: 60,
  });

  assert.equal(
    saveUiPreferences(
      { activeTab: 'focus', chartScope: 'all', todayPlanMinutes: 90 },
      mockStorage
    ),
    true
  );

  assert.deepEqual(loadUiPreferences(mockStorage), {
    activeTab: 'focus',
    chartScope: 'all',
    todayPlanMinutes: 90,
  });
});


