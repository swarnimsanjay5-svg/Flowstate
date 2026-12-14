import type {
  AnalyticsSummary,
  AppState,
  HeatmapDay,
  RadarItem,
  SmartAlert,
  StudySession,
  SubjectMetric,
  TodayPlanBlock,
  WeekOverWeekInsight,
} from '../types/study';
import {
  diffDays,
  formatDisplayDate,
  formatShortWeekday,
  getTodayIso,
  getWeekdayIndex,
  shiftIsoDate,
} from './dateUtils';

export const DEFAULT_SUBJECTS = [
  'Mathematics',
  'Science',
  'English',
  'Computing',
  'History',
  'Geography',
  'Economics',
];

export function formatHoursClean(hours: number): string {
  const rounded = Math.round(hours * 10) / 10;
  return Number.isInteger(rounded) ? `${rounded}` : rounded.toFixed(1);
}

export function getAllKnownSubjects(state: AppState): string[] {
  const set = new Set<string>(DEFAULT_SUBJECTS);
  state.sessions.forEach((s) => set.add(s.subject));
  state.exams.forEach((e) => set.add(e.subject));
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

export function sortSessionsNewestFirst(sessions: StudySession[]): StudySession[] {
  return [...sessions].sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return (b.createdAt || 0) - (a.createdAt || 0);
  });
}

export function filterSessions(
  sessions: StudySession[],
  filters: {
    search?: string;
    subject?: string;
    fromDate?: string;
    toDate?: string;
  }
): StudySession[] {
  const q = (filters.search || '').trim().toLowerCase();
  const sub = filters.subject || 'ALL';
  const fromDate = filters.fromDate || '';
  const toDate = filters.toDate || '';

  return sortSessionsNewestFirst(sessions).filter((s) => {
    if (sub !== 'ALL' && s.subject !== sub) return false;
    if (fromDate && s.date < fromDate) return false;
    if (toDate && s.date > toDate) return false;
    if (q) {
      const hay = `${s.subject} ${s.topic} ${s.notes || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function computeAnalytics(
  state: AppState,
  todayIso: string = getTodayIso()
): AnalyticsSummary {
  const today = todayIso;
  // "This week" = last 7 days, including today and the 6 days before it
  const weekStart = shiftIsoDate(today, -6);
  const prevWeekStart = shiftIsoDate(today, -13);
  const prevWeekEnd = shiftIsoDate(today, -7);

  const weekSessions = state.sessions.filter(
    (s) => s.date >= weekStart && s.date <= today
  );
  const prevWeekSessions = state.sessions.filter(
    (s) => s.date >= prevWeekStart && s.date <= prevWeekEnd
  );

  const weekMinutes = weekSessions.reduce((acc, s) => acc + s.minutes, 0);
  const prevWeekMinutes = prevWeekSessions.reduce((acc, s) => acc + s.minutes, 0);
  const weekHours = weekMinutes / 60;
  const goalHours = Math.max(1, Number(state.weeklyGoalHours) || 10);
  const goalPct = Math.min(100, Math.round((weekHours / goalHours) * 100));
  const hoursShort = Math.max(0, goalHours - weekHours);

  // Subject aggregations (chronological order for accurate Before -> After confidence trend)
  const chronologicalSessions = [...state.sessions].sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    return (a.createdAt || 0) - (b.createdAt || 0);
  });

  const subjectMap = new Map<
    string,
    {
      subject: string;
      totalMinutes: number;
      weekMinutes: number;
      sessionsCount: number;
      confSum: number;
      confHistory: number[];
      lastDate: string;
      activeDays: Set<string>;
    }
  >();

  chronologicalSessions.forEach((s) => {
    let st = subjectMap.get(s.subject);
    if (!st) {
      st = {
        subject: s.subject,
        totalMinutes: 0,
        weekMinutes: 0,
        sessionsCount: 0,
        confSum: 0,
        confHistory: [],
        lastDate: s.date,
        activeDays: new Set<string>(),
      };
      subjectMap.set(s.subject, st);
    }
    st.totalMinutes += s.minutes;
    if (s.date >= weekStart && s.date <= today) {
      st.weekMinutes += s.minutes;
    }
    st.sessionsCount += 1;
    st.confSum += s.confidence;
    st.confHistory.push(s.confidence);
    if (s.date > st.lastDate) st.lastDate = s.date;
    st.activeDays.add(s.date);
  });

  const subjectList: SubjectMetric[] = Array.from(subjectMap.values()).map((st) => {
    const avgConfidence = st.confSum / st.sessionsCount;
    const firstConfidence = st.confHistory[0] ?? 3;
    const latestConfidence = st.confHistory[st.confHistory.length - 1] ?? 3;
    const confidenceDelta = latestConfidence - firstConfidence;
    const daysSinceLast = Math.max(0, diffDays(st.lastDate, today));
    let status: SubjectMetric['status'] = 'healthy';
    let statusLabel = 'Healthy';
    if (
      avgConfidence < 2.6 ||
      daysSinceLast >= 7 ||
      (avgConfidence < 3.0 && daysSinceLast >= 4)
    ) {
      status = 'critical';
      statusLabel = 'Critical';
    } else if (daysSinceLast >= 4 || avgConfidence < 3.5 || st.activeDays.size < 2) {
      status = 'warning';
      statusLabel = 'Needs attention';
    }
    return {
      subject: st.subject,
      totalMinutes: st.totalMinutes,
      weekMinutes: st.weekMinutes,
      sessionsCount: st.sessionsCount,
      avgConfidence,
      firstConfidence,
      latestConfidence,
      confidenceDelta,
      confidenceHistory: st.confHistory.slice(-6),
      lastDate: st.lastDate,
      daysSinceLast,
      activeDaysCount: st.activeDays.size,
      status,
      statusLabel,
    };
  });

  // Weakest subject based on lowest recorded average confidence
  const weakestSubject =
    subjectList.length > 0
      ? [...subjectList].sort((a, b) => {
          if (a.avgConfidence !== b.avgConfidence) {
            return a.avgConfidence - b.avgConfidence;
          }
          return b.daysSinceLast - a.daysSinceLast;
        })[0]
      : null;

  // Daily minutes for streaks & 28-day heatmap
  const dailyMinutes: Record<string, number> = {};
  state.sessions.forEach((s) => {
    dailyMinutes[s.date] = (dailyMinutes[s.date] || 0) + s.minutes;
  });

  let currentStreak = 0;
  let cursor = dailyMinutes[today] > 0 ? today : shiftIsoDate(today, -1);
  if (dailyMinutes[cursor] > 0) {
    while (dailyMinutes[cursor] > 0) {
      currentStreak += 1;
      cursor = shiftIsoDate(cursor, -1);
    }
  }

  const sortedDates = Object.keys(dailyMinutes)
    .filter((d) => dailyMinutes[d] > 0)
    .sort();
  let bestStreak = 0;
  let run = 0;
  let prevD: string | null = null;
  sortedDates.forEach((d) => {
    if (prevD && diffDays(prevD, d) === 1) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > bestStreak) bestStreak = run;
    prevD = d;
  });

  const heatmapDays: HeatmapDay[] = [];
  let active28 = 0;
  for (let i = 27; i >= 0; i -= 1) {
    const dIso = shiftIsoDate(today, -i);
    const mins = dailyMinutes[dIso] || 0;
    if (mins > 0) active28 += 1;
    heatmapDays.push({
      date: dIso,
      dayNum: Number(dIso.slice(8, 10)),
      weekdayShort: formatShortWeekday(dIso),
      minutes: mins,
      isToday: dIso === today,
    });
  }
  const consistency28Pct = Math.round((active28 / 28) * 100);

  let wowInsight: WeekOverWeekInsight | null = null;
  if (
    prevWeekSessions.length >= 2 &&
    weekSessions.length >= 1 &&
    prevWeekMinutes > 0
  ) {
    const pctDelta = Math.round(
      ((weekMinutes - prevWeekMinutes) / prevWeekMinutes) * 100
    );
    wowInsight = {
      pctDelta,
      prevHours: prevWeekMinutes / 60,
      currHours: weekHours,
    };
  }

  // Revision Radar (topic-level priority)
  const topicMap = new Map<
    string,
    {
      subject: string;
      topic: string;
      confSum: number;
      count: number;
      lastDate: string;
      totalMinutes: number;
    }
  >();

  state.sessions.forEach((s) => {
    const topicLabel = (s.topic || 'General study').trim() || 'General study';
    const key = `${s.subject}|||${topicLabel}`;
    let t = topicMap.get(key);
    if (!t) {
      t = {
        subject: s.subject,
        topic: topicLabel,
        confSum: 0,
        count: 0,
        lastDate: s.date,
        totalMinutes: 0,
      };
      topicMap.set(key, t);
    }
    t.confSum += s.confidence;
    t.count += 1;
    t.totalMinutes += s.minutes;
    if (s.date > t.lastDate) t.lastDate = s.date;
  });

  const examBoostBySubject: Record<string, number> = {};
  state.exams.forEach((ex) => {
    const rem = diffDays(today, ex.date);
    if (rem >= 0 && rem <= 21) {
      const boost = Math.max(5, 25 - rem);
      examBoostBySubject[ex.subject] = Math.max(
        examBoostBySubject[ex.subject] || 0,
        boost
      );
    }
  });

  const radarItems: RadarItem[] = Array.from(topicMap.values())
    .map((t) => {
      const avgConfidence = t.confSum / t.count;
      const daysAgo = Math.max(0, diffDays(t.lastDate, today));
      const examBoost = examBoostBySubject[t.subject] || 0;
      const rawScore =
        (5 - avgConfidence) * 14 +
        Math.min(30, daysAgo * 3.5) +
        12 / t.count +
        examBoost;
      const score = Math.min(100, Math.max(8, Math.round(rawScore)));
      let tier: RadarItem['tier'] = 'Low';
      let action = 'Quick 15m summary check';
      if (score >= 65) {
        tier = 'High';
        action = 'Run a 25m active recall sprint + worked questions';
      } else if (score >= 40) {
        tier = 'Medium';
        action = 'Schedule a 20m spaced-review block';
      }
      return {
        subject: t.subject,
        topic: t.topic,
        avgConfidence,
        daysAgo,
        revisions: t.count,
        score,
        tier,
        action,
      };
    })
    .sort((a, b) => b.score - a.score);

  // Smart Alerts (F6)
  const alerts: SmartAlert[] = [];

  // 1. Date-based inactivity detection (prioritising Science if neglected 3+ days)
  const neglected = subjectList
    .filter((s) => s.daysSinceLast >= 3)
    .sort((a, b) => {
      if (a.subject === 'Science' && b.subject !== 'Science') return -1;
      if (b.subject === 'Science' && a.subject !== 'Science') return 1;
      return b.daysSinceLast - a.daysSinceLast;
    });

  if (neglected.length > 0) {
    const top = neglected[0];
    alerts.push({
      id: `inactive-${top.subject}`,
      tone: 'warning',
      label: 'Inactivity alert',
      title: `You haven't studied ${top.subject} for ${top.daysSinceLast} days. Time to revise it!`,
      meta: `Last logged ${formatDisplayDate(top.lastDate)} · Average confidence ${top.avgConfidence.toFixed(1)}/5`,
    });
  } else if (state.sessions.length > 0) {
    alerts.push({
      id: 'all-recent',
      tone: 'positive',
      label: 'Subject coverage',
      title: 'All tracked subjects have been studied within the last 2 days.',
      meta: `Consistent coverage across ${subjectList.length} subject${subjectList.length === 1 ? '' : 's'}.`,
    });
  } else {
    alerts.push({
      id: 'empty-start',
      tone: 'info',
      label: 'Ready to track',
      title: 'Log your first study session to activate date-based inactivity reminders.',
      meta: 'Alerts automatically flag any subject untouched for 3 or more days.',
    });
  }

  // 2. Weekly target shortfall or goal achievement alert
  if (hoursShort > 0.05) {
    const shortStr = formatHoursClean(hoursShort);
    const unit = shortStr === '1' ? 'hour' : 'hours';
    alerts.push({
      id: 'goal-shortfall',
      tone: 'critical',
      label: 'Weekly target',
      title: `You're ${shortStr} ${unit} short of this week's target.`,
      meta: `${weekHours.toFixed(1)}h logged out of ${goalHours.toFixed(1)}h goal in the last 7 days.`,
    });
  } else {
    alerts.push({
      id: 'goal-met',
      tone: 'positive',
      label: 'Weekly target',
      title: `Weekly target achieved with ${weekHours.toFixed(1)}h logged against your ${goalHours.toFixed(1)}h goal.`,
      meta: 'Keep your pace sustainable and focus extra time on lower-confidence topics.',
    });
  }

  // 3. Week-over-week productivity trend (when prior week data exists)
  if (wowInsight) {
    const dirWord = wowInsight.pctDelta >= 0 ? 'up' : 'down';
    alerts.push({
      id: 'wow-trend',
      tone: wowInsight.pctDelta >= 0 ? 'positive' : 'warning',
      label: 'Weekly trend',
      title: `Study time is ${dirWord} ${Math.abs(wowInsight.pctDelta)}% compared with the previous 7 days.`,
      meta: `${wowInsight.currHours.toFixed(1)}h this week vs ${wowInsight.prevHours.toFixed(1)}h last week.`,
    });
  }

  // 4. Urgent upcoming exam alert (date-driven daily pace)
  const urgentExams = state.exams
    .map((ex) => ({ exam: ex, daysLeft: diffDays(today, ex.date) }))
    .filter((item) => item.daysLeft >= 0 && item.daysLeft <= 14)
    .sort((a, b) => a.daysLeft - b.daysLeft);

  if (urgentExams.length > 0) {
    const ex = urgentExams[0];
    const dayText =
      ex.daysLeft === 0
        ? 'today'
        : `in ${ex.daysLeft} day${ex.daysLeft === 1 ? '' : 's'}`;
    alerts.push({
      id: `exam-${ex.exam.id}`,
      tone: ex.daysLeft <= 5 ? 'critical' : 'warning',
      label: 'Exam countdown',
      title: `${ex.exam.subject} assessment ("${ex.exam.title}") is ${dayText}.`,
      meta: `Scheduled for ${formatDisplayDate(ex.exam.date)} — check Revision Radar for top topics.`,
    });
  }

  // Ethical XP: +20 base per session + 1 XP per 3 mins capped at 90 mins (+30 max), +15 per completed Pomodoro
  let xp = 0;
  state.sessions.forEach((s) => {
    const cappedMins = Math.min(90, s.minutes);
    xp += 20 + Math.round(cappedMins / 3);
  });
  xp += (state.timer.completedPomodoros || 0) * 15;
  const level = Math.floor(xp / 200) + 1;
  const levelProgressPct = Math.round(((xp % 200) / 200) * 100);

  return {
    today,
    weekStart,
    weekSessions,
    prevWeekSessions,
    weekMinutes,
    weekHours,
    goalHours,
    goalPct,
    hoursShort,
    subjectList,
    weakestSubject,
    currentStreak,
    bestStreak,
    heatmapDays,
    active28,
    consistency28Pct,
    wowInsight,
    radarItems,
    alerts,
    xp,
    level,
    levelProgressPct,
  };
}

export function computeStudyDna(state: AppState, stats: AnalyticsSummary) {
  if (state.sessions.length === 0 || stats.subjectList.length === 0) {
    return null;
  }

  const mostConsistent = [...stats.subjectList].sort((a, b) => {
    if (b.activeDaysCount !== a.activeDaysCount) {
      return b.activeDaysCount - a.activeDaysCount;
    }
    return b.totalMinutes - a.totalMinutes;
  })[0];

  const mostNeglected = [...stats.subjectList].sort((a, b) => {
    if (b.daysSinceLast !== a.daysSinceLast) {
      return b.daysSinceLast - a.daysSinceLast;
    }
    return a.totalMinutes - b.totalMinutes;
  })[0];

  const totalConf = state.sessions.reduce((acc, s) => acc + s.confidence, 0);
  const avgConfidence = totalConf / state.sessions.length;
  const avgMinutes = Math.round(
    state.sessions.reduce((acc, s) => acc + s.minutes, 0) / state.sessions.length
  );

  const weekdayNames = [
    'Sunday',
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
  ];
  const weekdayTotals = [0, 0, 0, 0, 0, 0, 0];
  state.sessions.forEach((s) => {
    weekdayTotals[getWeekdayIndex(s.date)] += s.minutes;
  });
  let bestDayIdx = 0;
  for (let i = 1; i < 7; i += 1) {
    if (weekdayTotals[i] > weekdayTotals[bestDayIdx]) bestDayIdx = i;
  }

  return {
    mostConsistent,
    mostNeglected,
    avgConfidence,
    avgMinutes,
    peakWeekday: weekdayNames[bestDayIdx],
    rhythmLabel:
      avgMinutes >= 50
        ? `Deep-block learner (${avgMinutes}m avg)`
        : `Sprint-paced learner (${avgMinutes}m avg)`,
  };
}

export function generateCoachReply(
  userText: string,
  state: AppState,
  stats: AnalyticsSummary
): string {
  const q = userText.toLowerCase();
  if (state.sessions.length === 0) {
    return 'Your study log is currently empty. Add a study session in Sessions (or load the demo dataset) and I will analyse your weakest subjects, weekly shortfall, and revision priorities.';
  }

  if (q.includes('next') || q.includes('what should') || q.includes('priority')) {
    const top = stats.radarItems[0];
    const neglected = [...stats.subjectList].sort(
      (a, b) => b.daysSinceLast - a.daysSinceLast
    )[0];
    return `Start with ${top.subject} — "${top.topic}" (Priority ${top.score}/100, confidence ${top.avgConfidence.toFixed(1)}/5, last studied ${top.daysAgo === 0 ? 'today' : `${top.daysAgo}d ago`}). Recommended action: ${top.action}. Also keep an eye on ${neglected.subject} (${neglected.daysSinceLast}d gap).`;
  }

  if (q.includes('weak') || q.includes('struggl') || q.includes('confidence')) {
    const w = stats.weakestSubject!;
    return `Your weakest subject right now is ${w.subject}, averaging ${w.avgConfidence.toFixed(1)}/5 confidence across ${w.sessionsCount} session${w.sessionsCount === 1 ? '' : 's'}. Tackle it with two focused 25-minute active-recall sprints instead of passive re-reading.`;
  }

  if (
    q.includes('goal') ||
    q.includes('track') ||
    q.includes('target') ||
    q.includes('week')
  ) {
    if (stats.hoursShort <= 0.05) {
      return `You have already reached your ${stats.goalHours.toFixed(1)}h weekly target (${stats.weekHours.toFixed(1)}h logged in the last 7 days). Use any extra energy for light spaced review of lower-confidence topics.`;
    }
    return `You have logged ${stats.weekHours.toFixed(1)}h out of your ${stats.goalHours.toFixed(1)}h target (${stats.goalPct}%). You are ${formatHoursClean(stats.hoursShort)} hours short — two 45-minute sessions a day over the next couple of days will close that gap comfortably.`;
  }

  if (q.includes('plan') || q.includes('60') || q.includes('schedule')) {
    const top1 = stats.radarItems[0];
    const top2 = stats.radarItems[1] || top1;
    return `60-Minute Balanced Plan: (1) 25m active recall on ${top1.subject} · ${top1.topic}; (2) 5m stretch & water break; (3) 25m worked problems on ${top2.subject} · ${top2.topic}; (4) 5m confidence check-in and log notes.`;
  }

  if (q.includes('exam') || q.includes('test') || q.includes('ready')) {
    if (state.exams.length === 0) {
      return 'You have no exams saved yet. Add your assessment dates in the Planner tab so I can factor exam urgency into your revision priorities.';
    }
    const soonest = [...state.exams].sort((a, b) => a.date.localeCompare(b.date))[0];
    const rem = diffDays(stats.today, soonest.date);
    const sub = stats.subjectList.find((s) => s.subject === soonest.subject);
    const confNote = sub
      ? `current confidence is ${sub.avgConfidence.toFixed(1)}/5`
      : 'no sessions logged for it yet';
    return `Your nearest exam is ${soonest.subject} ("${soonest.title}") in ${rem} day${rem === 1 ? '' : 's'} (${formatDisplayDate(soonest.date)}); ${confNote}. Aim for short daily recall blocks until exam day.`;
  }

  const top = stats.radarItems[0];
  return `Quick check-in: ${stats.weekHours.toFixed(1)}h studied in the last 7 days (${stats.goalPct}% of your ${stats.goalHours.toFixed(1)}h goal), ${stats.currentStreak}-day streak, and top revision priority is ${top.subject} · ${top.topic}. Ask me about your weakest subject, weekly target, exams, or a 60-minute plan.`;
}

export function buildReportPlainText(stats: AnalyticsSummary): string {
  const lines = [
    'FLOWSTATE — WEEKLY INTELLIGENCE REPORT',
    `Generated: ${formatDisplayDate(stats.today)}`,
    `Window: ${formatDisplayDate(stats.weekStart)} to ${formatDisplayDate(stats.today)}`,
    '',
    '1. WEEKLY SUMMARY',
    `- Total Studied (Last 7 Days): ${stats.weekHours.toFixed(1)} hours (${stats.weekSessions.length} sessions)`,
    `- Weekly Target: ${stats.goalHours.toFixed(1)} hours (${stats.goalPct}% achieved)`,
    `- Current Streak: ${stats.currentStreak} days | 28-Day Consistency: ${stats.consistency28Pct}%`,
    stats.wowInsight
      ? `- Week-over-Week Change: ${stats.wowInsight.pctDelta >= 0 ? '+' : ''}${stats.wowInsight.pctDelta}%`
      : '- Week-over-Week Change: Needs 2 weeks of data',
    '',
    '2. SUBJECT BREAKDOWN & CONFIDENCE',
    stats.weakestSubject
      ? `- Weakest Subject: ${stats.weakestSubject.subject} (${stats.weakestSubject.avgConfidence.toFixed(1)}/5)`
      : '- Weakest Subject: N/A',
  ];

  stats.subjectList.forEach((s) => {
    lines.push(
      `  • ${s.subject}: ${(s.weekMinutes / 60).toFixed(1)}h this week | Avg confidence ${s.avgConfidence.toFixed(1)}/5 | Status: ${s.statusLabel}`
    );
  });

  lines.push('');
  lines.push('3. NEXT WEEK ACTION PLAN');
  if (stats.radarItems.length > 0) {
    stats.radarItems.slice(0, 3).forEach((r, idx) => {
      lines.push(
        `  ${idx + 1}. ${r.subject} · ${r.topic} (Priority ${r.score}/100) — ${r.action}`
      );
    });
  } else {
    lines.push('  • Log study sessions to unlock topic-level recommendations.');
  }

  return lines.join('\n');
}

/**
 * Auto-builds a timed Today's Study Plan (e.g. 45m, 60m, 90m, 120m)
 * prioritized by neglected subjects, low confidence, and upcoming exam proximity.
 */
export function buildTodayStudyPlan(
  state: AppState,
  stats: AnalyticsSummary,
  totalMinutes: number
): TodayPlanBlock[] {
  const clamped = Math.max(25, Math.min(180, Math.round(totalMinutes)));

  // Pick top distinct study targets from Revision Radar, falling back to starter defaults
  interface Candidate {
    subject: string;
    topic: string;
    reason: string;
    priority: number;
  }

  const examDaysMap = new Map<string, number>();
  state.exams.forEach((ex) => {
    const d = diffDays(stats.today, ex.date);
    if (d >= 0 && (!examDaysMap.has(ex.subject) || d < examDaysMap.get(ex.subject)!)) {
      examDaysMap.set(ex.subject, d);
    }
  });

  const subjectMetricMap = new Map(stats.subjectList.map((s) => [s.subject, s]));

  const candidates: Candidate[] = [];
  const usedSubjects = new Set<string>();

  for (const r of stats.radarItems) {
    if (usedSubjects.has(r.subject)) continue;
    usedSubjects.add(r.subject);
    const subMetric = subjectMetricMap.get(r.subject);
    const examDays = examDaysMap.get(r.subject);
    const reasons: string[] = [];
    if (subMetric && subMetric.daysSinceLast >= 3) {
      reasons.push(`Untouched ${subMetric.daysSinceLast}d`);
    }
    if (r.avgConfidence <= 3) {
      reasons.push(`Confidence ${r.avgConfidence.toFixed(1)}/5`);
    }
    if (examDays !== undefined && examDays <= 21) {
      reasons.push(examDays === 0 ? 'Exam today' : `Exam in ${examDays}d`);
    }
    if (reasons.length === 0) {
      reasons.push('Spaced recall boost');
    }
    candidates.push({
      subject: r.subject,
      topic: r.topic,
      reason: reasons.slice(0, 2).join(' · '),
      priority: r.score,
    });
  }

  if (candidates.length === 0) {
    candidates.push(
      {
        subject: 'Science',
        topic: 'Core Concepts Review',
        reason: 'Suggested first sprint',
        priority: 80,
      },
      {
        subject: 'Mathematics',
        topic: 'Timed Practice Set',
        reason: 'Active problem solving',
        priority: 70,
      },
      {
        subject: 'English',
        topic: 'Key Notes & Summary',
        reason: 'Balanced daily coverage',
        priority: 60,
      }
    );
  }

  // Decide sprint slot durations so study + short breaks fit cleanly into totalMinutes
  const slotDurations: number[] =
    clamped <= 45
      ? [20, 20]
      : clamped <= 60
      ? [25, 25]
      : clamped <= 90
      ? [30, 25, 25]
      : [30, 30, 25, 20];

  const blocks: TodayPlanBlock[] = [];
  slotDurations.forEach((mins, idx) => {
    const pick = candidates[idx % candidates.length];
    blocks.push({
      id: `plan-study-${idx}`,
      kind: 'study',
      subject: pick.subject,
      topic: pick.topic,
      minutes: mins,
      reason: pick.reason,
    });
    if (idx < slotDurations.length - 1) {
      const breakMins = clamped <= 45 ? 5 : clamped === 60 ? 10 : 5;
      blocks.push({
        id: `plan-break-${idx}`,
        kind: 'break',
        subject: 'Short Break',
        topic: 'Stretch, hydrate & rest eyes',
        minutes: breakMins,
        reason: 'Memory consolidation pause',
      });
    }
  });

  return blocks;
}

