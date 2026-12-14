import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Check, Pencil, Search, Trash2, X } from 'lucide-react';
import type { StudySession } from '../types/study';
import { formatDisplayDate, getTodayIso, shiftIsoDate } from '../utils/dateUtils';
import { DEFAULT_SUBJECTS, filterSessions } from '../utils/analytics';
import { validateSessionInput } from '../utils/validation';

interface SessionsTabProps {
  sessions: StudySession[];
  knownSubjects: string[];
  focusTopicSignal: number;
  onSaveSession: (
    payload: Omit<StudySession, 'id' | 'createdAt'>,
    editId?: string
  ) => void;
  onDeleteSession: (id: string) => void;
}

const CONFIDENCE_LABELS: Record<number, string> = {
  1: '1 — Struggling',
  2: '2 — Needs review',
  3: '3 — Fair',
  4: '4 — Solid',
  5: '5 — Mastered',
};

const CONFIDENCE_COLOR = (val: number) => {
  if (val <= 2) return 'text-[var(--fs-danger)]';
  if (val === 3) return 'text-[var(--fs-warning)]';
  return 'text-[var(--fs-positive)]';
};

export function SessionsTab({
  sessions,
  knownSubjects,
  focusTopicSignal,
  onSaveSession,
  onDeleteSession,
}: SessionsTabProps) {
  const formPanelRef = useRef<HTMLDivElement>(null);
  const minutesInputRef = useRef<HTMLInputElement>(null);
  const topicInputRef = useRef<HTMLInputElement>(null);

  const [editId, setEditId] = useState<string>('');
  const [date, setDate] = useState<string>(() => getTodayIso());
  const [subject, setSubject] = useState<string>('Mathematics');
  const [customSubject, setCustomSubject] = useState<string>('');
  const [topic, setTopic] = useState<string>('');
  const [minutes, setMinutes] = useState<string>('');
  const [confidence, setConfidence] = useState<number>(3);
  const [notes, setNotes] = useState<string>('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{ text: string; isError: boolean } | null>(
    null
  );

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterSubject, setFilterSubject] = useState<string>('ALL');
  const [filterFrom, setFilterFrom] = useState<string>('');
  const [filterTo, setFilterTo] = useState<string>('');

  useEffect(() => {
    if (focusTopicSignal > 0 && topicInputRef.current) {
      topicInputRef.current.focus();
    }
  }, [focusTopicSignal]);

  const filteredSessions = filterSessions(sessions, {
    search: searchQuery,
    subject: filterSubject,
    fromDate: filterFrom,
    toDate: filterTo,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateSessionInput({
      date,
      subject,
      customSubject,
      topic,
      minutes,
      confidence,
      notes,
    });

    if (!validation.valid) {
      setFieldErrors(validation.errors);
      setFeedback({ text: validation.firstError, isError: true });
      return;
    }

    const resolvedSubject =
      subject === '__custom__' ? customSubject.trim() : subject.trim();
    const resolvedTopic = topic.trim() || 'General study';

    onSaveSession(
      {
        date: date.trim(),
        subject: resolvedSubject,
        topic: resolvedTopic,
        minutes: Math.round(Number(minutes)),
        confidence,
        notes: notes.trim(),
      },
      editId || undefined
    );

    setFieldErrors({});
    if (editId) {
      setFeedback({
        text: 'Session updated and dashboard recalculated.',
        isError: false,
      });
      setEditId('');
    } else {
      setFeedback({
        text: 'Session saved locally. Dashboard, chart, and alerts updated.',
        isError: false,
      });
    }
    setTopic('');
    setMinutes('');
    setNotes('');
    if (subject === '__custom__') {
      setSubject(resolvedSubject);
      setCustomSubject('');
    }
  };

  const handleStartEdit = (session: StudySession) => {
    setEditId(session.id);
    setDate(session.date);
    if (DEFAULT_SUBJECTS.includes(session.subject)) {
      setSubject(session.subject);
      setCustomSubject('');
    } else {
      setSubject('__custom__');
      setCustomSubject(session.subject);
    }
    setTopic(session.topic);
    setMinutes(String(session.minutes));
    setConfidence(session.confidence);
    setNotes(session.notes || '');
    setFieldErrors({});
    setFeedback(null);
    formPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => minutesInputRef.current?.focus(), 180);
  };

  const handleCancelEdit = () => {
    setEditId('');
    setDate(getTodayIso());
    setSubject('Mathematics');
    setCustomSubject('');
    setTopic('');
    setMinutes('');
    setConfidence(3);
    setNotes('');
    setFieldErrors({});
    setFeedback(null);
  };

  const applyDatePreset = (daysBack: number) => {
    const today = getTodayIso();
    setFilterFrom(shiftIsoDate(today, -(daysBack - 1)));
    setFilterTo(today);
  };

  const clearFilters = () => {
    setSearchQuery('');
    setFilterSubject('ALL');
    setFilterFrom('');
    setFilterTo('');
  };

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    filterSubject !== 'ALL' ||
    Boolean(filterFrom) ||
    Boolean(filterTo);

  return (
    <div className="flex flex-col gap-8">
      {/* F1 & F3: Add / Edit Study Session Form */}
      <section
        ref={formPanelRef}
        aria-labelledby="session-form-heading"
        className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface)] p-5 sm:p-6"
      >
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--fs-border)] pb-4">
          <div>
            <h1
              id="session-form-heading"
              className="font-display text-xl font-bold text-[var(--fs-text)]"
            >
              {editId ? 'Edit Study Session' : 'Log Study Session'}
            </h1>
            <p className="mt-0.5 text-sm text-[var(--fs-text-muted)]">
              {editId
                ? 'Update the details below and save to recalculate all totals and alerts.'
                : 'Record date, subject, minutes studied, and confidence (1–5). Saved automatically in your browser.'}
            </p>
          </div>
          {editId && (
            <button
              type="button"
              onClick={handleCancelEdit}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--fs-border-strong)] bg-[var(--fs-surface-raised)] px-3 py-1.5 text-xs font-medium text-[var(--fs-text)] transition-colors hover:border-[var(--fs-accent)]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Cancel Edit</span>
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {/* Date */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="session-date"
                className="text-xs font-medium text-[var(--fs-text-muted)]"
              >
                Date <span className="text-[var(--fs-danger)]">*</span>
              </label>
              <input
                id="session-date"
                type="date"
                value={date}
                max={getTodayIso()}
                onChange={(e) => {
                  setDate(e.target.value);
                  if (fieldErrors.date) {
                    setFieldErrors((prev) => ({ ...prev, date: '' }));
                  }
                }}
                aria-invalid={Boolean(fieldErrors.date)}
                className={`font-mono-tabular min-h-[44px] rounded-lg border bg-[var(--fs-surface-subtle)] px-3.5 text-sm text-[var(--fs-text)] transition-colors focus:border-[var(--fs-accent)] focus:outline-none ${
                  fieldErrors.date ? 'border-rose-500' : 'border-[var(--fs-border-strong)]'
                }`}
              />
              {fieldErrors.date && (
                <span className="text-xs text-[var(--fs-danger)]">{fieldErrors.date}</span>
              )}
            </div>

            {/* Subject */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="session-subject"
                className="text-xs font-medium text-[var(--fs-text-muted)]"
              >
                Subject <span className="text-[var(--fs-danger)]">*</span>
              </label>
              <select
                id="session-subject"
                value={subject}
                onChange={(e) => {
                  setSubject(e.target.value);
                  if (fieldErrors.subject) {
                    setFieldErrors((prev) => ({ ...prev, subject: '' }));
                  }
                }}
                className="min-h-[44px] rounded-lg border border-[var(--fs-border-strong)] bg-[var(--fs-surface-subtle)] px-3.5 text-sm text-[var(--fs-text)] transition-colors focus:border-[var(--fs-accent)] focus:outline-none"
              >
                {DEFAULT_SUBJECTS.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
                {knownSubjects
                  .filter((sub) => !DEFAULT_SUBJECTS.includes(sub))
                  .map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                <option value="__custom__">Other (Custom Subject)…</option>
              </select>
              {fieldErrors.subject && subject !== '__custom__' && (
                <span className="text-xs text-[var(--fs-danger)]">{fieldErrors.subject}</span>
              )}
            </div>

            {/* Custom Subject */}
            {subject === '__custom__' && (
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="session-custom-subject"
                  className="text-xs font-medium text-[var(--fs-text-muted)]"
                >
                  Custom Subject Name <span className="text-[var(--fs-danger)]">*</span>
                </label>
                <input
                  id="session-custom-subject"
                  type="text"
                  maxLength={40}
                  value={customSubject}
                  onChange={(e) => {
                    setCustomSubject(e.target.value);
                    if (fieldErrors.subject) {
                      setFieldErrors((prev) => ({ ...prev, subject: '' }));
                    }
                  }}
                  placeholder="e.g. Biology, Psychology"
                  aria-invalid={Boolean(fieldErrors.subject)}
                  className={`min-h-[44px] rounded-lg border bg-[var(--fs-surface-subtle)] px-3.5 text-sm text-[var(--fs-text)] placeholder:text-[var(--fs-text-soft)] focus:border-[var(--fs-accent)] focus:outline-none ${
                    fieldErrors.subject ? 'border-rose-500' : 'border-[var(--fs-border-strong)]'
                  }`}
                />
                {fieldErrors.subject && (
                  <span className="text-xs text-[var(--fs-danger)]">{fieldErrors.subject}</span>
                )}
              </div>
            )}

            {/* Topic */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="session-topic"
                className="text-xs font-medium text-[var(--fs-text-muted)]"
              >
                Topic <span className="text-[var(--fs-text-soft)]">(optional)</span>
              </label>
              <input
                ref={topicInputRef}
                id="session-topic"
                type="text"
                maxLength={80}
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g. Algebra — Quadratics"
                className="min-h-[44px] rounded-lg border border-[var(--fs-border-strong)] bg-[var(--fs-surface-subtle)] px-3.5 text-sm text-[var(--fs-text)] placeholder:text-[var(--fs-text-soft)] focus:border-[var(--fs-accent)] focus:outline-none"
              />
            </div>

            {/* Minutes Studied */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="session-minutes"
                className="text-xs font-medium text-[var(--fs-text-muted)]"
              >
                Minutes Studied <span className="text-[var(--fs-danger)]">*</span>
              </label>
              <input
                ref={minutesInputRef}
                id="session-minutes"
                type="number"
                min={1}
                max={600}
                step={1}
                value={minutes}
                onChange={(e) => {
                  setMinutes(e.target.value);
                  if (fieldErrors.minutes) {
                    setFieldErrors((prev) => ({ ...prev, minutes: '' }));
                  }
                }}
                placeholder="45"
                aria-invalid={Boolean(fieldErrors.minutes)}
                className={`font-mono-tabular min-h-[44px] rounded-lg border bg-[var(--fs-surface-subtle)] px-3.5 text-sm text-[var(--fs-text)] placeholder:text-[var(--fs-text-soft)] focus:border-[var(--fs-accent)] focus:outline-none ${
                  fieldErrors.minutes ? 'border-rose-500' : 'border-[var(--fs-border-strong)]'
                }`}
              />
              {fieldErrors.minutes && (
                <span className="text-xs text-[var(--fs-danger)]">{fieldErrors.minutes}</span>
              )}
            </div>

            {/* Confidence 1-5 */}
            <div className="flex flex-col gap-1.5 sm:col-span-2 lg:col-span-2">
              <div className="flex items-baseline justify-between gap-2">
                <span
                  id="confidence-group-label"
                  className="text-xs font-medium text-[var(--fs-text-muted)]"
                >
                  Confidence (1–5) <span className="text-[var(--fs-danger)]">*</span>
                </span>
                <span className={`text-xs font-semibold ${CONFIDENCE_COLOR(confidence)}`}>
                  {CONFIDENCE_LABELS[confidence]}
                </span>
              </div>
              <div
                role="radiogroup"
                aria-labelledby="confidence-group-label"
                className="grid grid-cols-5 gap-2"
              >
                {[1, 2, 3, 4, 5].map((level) => {
                  const selected = confidence === level;
                  return (
                    <button
                      key={level}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      aria-label={`Confidence ${level} out of 5`}
                      onClick={() => setConfidence(level)}
                      className={`font-mono-tabular min-h-[44px] rounded-lg border text-sm font-semibold transition-colors ${
                        selected
                          ? 'border-[var(--fs-accent)] bg-[var(--fs-accent)] text-[var(--fs-accent-ink)]'
                          : 'border-[var(--fs-border-strong)] bg-[var(--fs-surface-subtle)] text-[var(--fs-text)] hover:border-[var(--fs-accent)]'
                      }`}
                    >
                      {level}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Optional Notes */}
            <div className="flex flex-col gap-1.5 sm:col-span-2 lg:col-span-3">
              <label
                htmlFor="session-notes"
                className="text-xs font-medium text-[var(--fs-text-muted)]"
              >
                Session Notes <span className="text-[var(--fs-text-soft)]">(optional)</span>
              </label>
              <textarea
                id="session-notes"
                rows={2}
                maxLength={240}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Key concepts covered, mistakes to revisit, or questions for next time"
                className="rounded-lg border border-[var(--fs-border-strong)] bg-[var(--fs-surface-subtle)] px-3.5 py-2.5 text-sm text-[var(--fs-text)] placeholder:text-[var(--fs-text-soft)] focus:border-[var(--fs-accent)] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <div
              role="alert"
              data-testid="session-form-feedback"
              className={`text-sm font-medium ${
                feedback?.isError ? 'text-[var(--fs-danger)]' : 'text-[var(--fs-positive)]'
              }`}
            >
              {feedback?.text || ''}
            </div>

            <motion.button
              type="submit"
              whileTap={{ scale: 0.97 }}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[var(--fs-accent)] px-5 py-2.5 text-sm font-semibold text-[var(--fs-accent-ink)] transition-colors hover:bg-[var(--fs-accent-hover)]"
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              <span>{editId ? 'Save Changes' : 'Save Study Session'}</span>
            </motion.button>
          </div>
        </form>
      </section>

      {/* F2 & F4: Saved History with Live Search, Category & Date Range Filters */}
      <section
        aria-labelledby="history-heading"
        className="flex flex-col gap-5 rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface)] p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--fs-border)] pb-4">
          <div>
            <h2
              id="history-heading"
              className="font-display text-xl font-bold text-[var(--fs-text)]"
            >
              Saved Study History
            </h2>
            <p className="mt-0.5 text-sm text-[var(--fs-text-muted)]">
              Newest sessions first · Persisted automatically in local browser storage
            </p>
          </div>
          <span
            data-testid="history-count"
            className="font-mono-tabular text-xs font-medium text-[var(--fs-text-muted)]"
          >
            Showing {filteredSessions.length} of {sessions.length} record
            {sessions.length === 1 ? '' : 's'}
          </span>
        </div>

        {/* Filter Bar */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-12">
          <div className="relative lg:col-span-4">
            <label htmlFor="filter-search" className="sr-only">
              Search topic, subject, or notes
            </label>
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--fs-text-soft)]"
              aria-hidden="true"
            />
            <input
              id="filter-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search topic, subject, or notes…"
              className="min-h-[42px] w-full rounded-lg border border-[var(--fs-border-strong)] bg-[var(--fs-surface-subtle)] py-2 pr-3.5 pl-10 text-sm text-[var(--fs-text)] placeholder:text-[var(--fs-text-soft)] focus:border-[var(--fs-accent)] focus:outline-none"
            />
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="filter-subject" className="sr-only">
              Filter by subject
            </label>
            <select
              id="filter-subject"
              value={filterSubject}
              onChange={(e) => setFilterSubject(e.target.value)}
              className="min-h-[42px] w-full rounded-lg border border-[var(--fs-border-strong)] bg-[var(--fs-surface-subtle)] px-3 text-sm text-[var(--fs-text)] focus:border-[var(--fs-accent)] focus:outline-none"
            >
              <option value="ALL">All Subjects</option>
              {knownSubjects.map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="filter-from" className="sr-only">
              From date
            </label>
            <input
              id="filter-from"
              type="date"
              value={filterFrom}
              onChange={(e) => setFilterFrom(e.target.value)}
              aria-label="Filter from date"
              className="font-mono-tabular min-h-[42px] w-full rounded-lg border border-[var(--fs-border-strong)] bg-[var(--fs-surface-subtle)] px-3 text-xs text-[var(--fs-text)] focus:border-[var(--fs-accent)] focus:outline-none"
            />
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="filter-to" className="sr-only">
              To date
            </label>
            <input
              id="filter-to"
              type="date"
              value={filterTo}
              onChange={(e) => setFilterTo(e.target.value)}
              aria-label="Filter to date"
              className="font-mono-tabular min-h-[42px] w-full rounded-lg border border-[var(--fs-border-strong)] bg-[var(--fs-surface-subtle)] px-3 text-xs text-[var(--fs-text)] focus:border-[var(--fs-accent)] focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1.5 lg:col-span-2">
            <button
              type="button"
              onClick={() => applyDatePreset(7)}
              className="min-h-[42px] flex-1 rounded-lg border border-[var(--fs-border-strong)] bg-[var(--fs-surface-subtle)] px-2 text-xs font-semibold text-[var(--fs-text-muted)] transition-colors hover:border-[var(--fs-accent)] hover:text-[var(--fs-text)]"
            >
              7D
            </button>
            <button
              type="button"
              onClick={() => applyDatePreset(30)}
              className="min-h-[42px] flex-1 rounded-lg border border-[var(--fs-border-strong)] bg-[var(--fs-surface-subtle)] px-2 text-xs font-semibold text-[var(--fs-text-muted)] transition-colors hover:border-[var(--fs-accent)] hover:text-[var(--fs-text)]"
            >
              30D
            </button>
            <button
              type="button"
              onClick={clearFilters}
              className="min-h-[42px] flex-1 rounded-lg border border-[var(--fs-border-strong)] bg-[var(--fs-surface-subtle)] px-2 text-xs font-semibold text-[var(--fs-text-muted)] transition-colors hover:border-[var(--fs-accent)] hover:text-[var(--fs-text)]"
            >
              All
            </button>
          </div>
        </div>

        {/* Empty / Filtered Empty State */}
        {filteredSessions.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-[var(--fs-border-strong)] bg-[var(--fs-surface-subtle)] px-6 py-12 text-center">
            <p className="text-sm font-medium text-[var(--fs-text)]">
              {sessions.length === 0
                ? 'No study sessions recorded yet'
                : 'No sessions match your current search or filters'}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="min-h-[38px] rounded-lg border border-[var(--fs-border-strong)] bg-[var(--fs-surface)] px-4 py-1.5 text-xs font-semibold text-[var(--fs-text)] transition-colors hover:border-[var(--fs-accent)]"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--fs-border)] text-xs font-medium text-[var(--fs-text-muted)]">
                    <th className="py-3 pr-4">Date</th>
                    <th className="py-3 pr-4">Subject</th>
                    <th className="py-3 pr-4">Topic &amp; Notes</th>
                    <th className="py-3 pr-4 text-right">Minutes</th>
                    <th className="py-3 pr-4 text-right">Confidence</th>
                    <th className="py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--fs-border)]">
                  {filteredSessions.map((s) => (
                    <tr
                      key={s.id}
                      className="transition-colors hover:bg-[var(--fs-surface-raised)]/60"
                    >
                      <td className="font-mono-tabular py-3.5 pr-4 text-xs text-[var(--fs-text-muted)] whitespace-nowrap">
                        {formatDisplayDate(s.date)}
                      </td>
                      <td className="py-3.5 pr-4 font-semibold text-[var(--fs-secondary)] whitespace-nowrap">
                        {s.subject}
                      </td>
                      <td className="py-3.5 pr-4">
                        <div className="font-medium text-[var(--fs-text)]">{s.topic}</div>
                        {s.notes && (
                          <div className="mt-0.5 text-xs text-[var(--fs-text-muted)]">
                            {s.notes}
                          </div>
                        )}
                      </td>
                      <td className="font-mono-tabular py-3.5 pr-4 text-right font-medium text-[var(--fs-text)] whitespace-nowrap">
                        {s.minutes}m
                      </td>
                      <td
                        className={`font-mono-tabular py-3.5 pr-4 text-right font-semibold whitespace-nowrap ${CONFIDENCE_COLOR(
                          s.confidence
                        )}`}
                      >
                        {s.confidence}/5
                      </td>
                      <td className="py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleStartEdit(s)}
                            aria-label={`Edit ${s.subject} — ${s.topic}`}
                            className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-[var(--fs-border-strong)] bg-[var(--fs-surface-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--fs-text)] transition-colors hover:border-[var(--fs-accent)]"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (editId === s.id) handleCancelEdit();
                              onDeleteSession(s.id);
                            }}
                            aria-label={`Delete ${s.subject} — ${s.topic}`}
                            className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-rose-500/35 bg-[var(--fs-surface-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--fs-danger)] transition-colors hover:border-rose-500 hover:bg-rose-500/10"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List */}
            <div className="flex flex-col divide-y divide-[var(--fs-border)] md:hidden">
              {filteredSessions.map((s) => (
                <article
                  key={s.id}
                  className="flex flex-col gap-2.5 py-4 first:pt-1 last:pb-1"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm font-semibold text-[var(--fs-secondary)]">
                      {s.subject}
                    </span>
                    <span className="font-mono-tabular text-xs text-[var(--fs-text-muted)]">
                      {formatDisplayDate(s.date)}
                    </span>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[var(--fs-text)]">{s.topic}</p>
                    {s.notes && (
                      <p className="mt-0.5 text-xs text-[var(--fs-text-muted)]">{s.notes}</p>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-3 pt-1">
                    <div className="font-mono-tabular flex items-center gap-2 text-xs text-[var(--fs-text-muted)]">
                      <span>{s.minutes} mins</span>
                      <span aria-hidden="true">·</span>
                      <span className={`font-semibold ${CONFIDENCE_COLOR(s.confidence)}`}>
                        Confidence {s.confidence}/5
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleStartEdit(s)}
                        aria-label={`Edit ${s.subject} — ${s.topic}`}
                        className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-[var(--fs-border-strong)] bg-[var(--fs-surface-subtle)] px-3 text-xs font-medium text-[var(--fs-text)]"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (editId === s.id) handleCancelEdit();
                          onDeleteSession(s.id);
                        }}
                        aria-label={`Delete ${s.subject} — ${s.topic}`}
                        className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-rose-500/35 bg-[var(--fs-surface-subtle)] px-3 text-xs font-medium text-[var(--fs-danger)]"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
