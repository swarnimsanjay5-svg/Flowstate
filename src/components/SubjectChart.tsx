import { useState } from 'react';
import { motion } from 'motion/react';
import type { SubjectMetric } from '../types/study';

interface SubjectChartProps {
  subjects: SubjectMetric[];
  scope: 'week' | 'all';
  onScopeChange: (scope: 'week' | 'all') => void;
}

const BAR_COLORS = [
  'var(--fs-accent)',
  'var(--fs-secondary)',
  '#0d9488',
  '#d97706',
  '#6366f1',
];

export function SubjectChart({
  subjects,
  scope,
  onScopeChange,
}: SubjectChartProps) {
  const [hoveredSubject, setHoveredSubject] = useState<string | null>(null);

  const data = subjects
    .map((s, idx) => {
      const mins = scope === 'week' ? s.weekMinutes : s.totalMinutes;
      return {
        subject: s.subject,
        minutes: mins,
        hours: Number((mins / 60).toFixed(2)),
        avgConfidence: s.avgConfidence,
        color: BAR_COLORS[idx % BAR_COLORS.length],
      };
    })
    .sort((a, b) => b.minutes - a.minutes);

  const maxHours = Math.max(1, ...data.map((d) => d.hours));
  const yCeiling = Math.ceil(maxHours * 2) / 2;
  const ticks = [yCeiling, Number((yCeiling / 2).toFixed(1)), 0];

  const activeItem = data.find((d) => d.subject === hoveredSubject) || null;

  return (
    <div className="flex h-full flex-col justify-between gap-5 rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface)] p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-[var(--fs-text)]">
            Study Time per Subject
          </h2>
          <p className="mt-0.5 text-sm text-[var(--fs-text-muted)]">
            {activeItem
              ? `${activeItem.subject} · ${activeItem.hours.toFixed(1)}h (${activeItem.minutes}m) · Confidence ${activeItem.avgConfidence.toFixed(1)}/5`
              : scope === 'week'
              ? 'Hours studied in the last 7 days'
              : 'Total recorded hours across all dates'}
          </p>
        </div>

        <div
          role="group"
          aria-label="Chart timeframe"
          className="inline-flex rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface-subtle)] p-1"
        >
          <button
            type="button"
            onClick={() => onScopeChange('week')}
            className={`min-h-[34px] rounded-md px-3 text-xs font-semibold whitespace-nowrap transition-colors ${
              scope === 'week'
                ? 'bg-[var(--fs-surface-raised)] text-[var(--fs-accent-text)]'
                : 'text-[var(--fs-text-muted)] hover:text-[var(--fs-text)]'
            }`}
          >
            Last 7 Days
          </button>
          <button
            type="button"
            onClick={() => onScopeChange('all')}
            className={`min-h-[34px] rounded-md px-3 text-xs font-semibold whitespace-nowrap transition-colors ${
              scope === 'all'
                ? 'bg-[var(--fs-surface-raised)] text-[var(--fs-accent-text)]'
                : 'text-[var(--fs-text-muted)] hover:text-[var(--fs-text)]'
            }`}
          >
            All Time
          </button>
        </div>
      </div>

      {data.length === 0 ? (
        <div className="flex min-h-[220px] flex-col items-center justify-center rounded-lg border border-dashed border-[var(--fs-border-strong)] bg-[var(--fs-surface-subtle)] p-6 text-center">
          <p className="text-sm font-medium text-[var(--fs-text)]">
            No study time charted yet
          </p>
          <p className="mt-1 max-w-sm text-xs text-[var(--fs-text-muted)]">
            Log your first study session or load sample data to compare hours across subjects.
          </p>
        </div>
      ) : (
        <div
          data-testid="subject-hours-chart"
          className="relative flex min-h-[230px] items-end gap-3 pt-4"
        >
          {/* Y-Axis Scale */}
          <div className="flex h-[196px] flex-col justify-between pb-7 pr-2 text-right font-mono-tabular text-[11px] text-[var(--fs-text-soft)]">
            {ticks.map((tick) => (
              <span key={tick}>{tick}h</span>
            ))}
          </div>

          {/* Bars + Gridlines */}
          <div className="relative flex-1">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 bottom-7 flex flex-col justify-between"
            >
              {ticks.map((tick) => (
                <div
                  key={tick}
                  className="w-full border-t border-[var(--fs-border)]"
                />
              ))}
            </div>

            <div className="relative grid h-[196px] auto-cols-fr grid-flow-col items-end gap-3 sm:gap-5">
              {data.map((item) => {
                const pct = Math.max(
                  item.hours > 0 ? 4 : 0,
                  Math.min(100, (item.hours / yCeiling) * 100)
                );
                const isHovered = hoveredSubject === item.subject;
                return (
                  <button
                    key={item.subject}
                    type="button"
                    onMouseEnter={() => setHoveredSubject(item.subject)}
                    onMouseLeave={() => setHoveredSubject(null)}
                    onFocus={() => setHoveredSubject(item.subject)}
                    onBlur={() => setHoveredSubject(null)}
                    aria-label={`${item.subject}: ${item.hours.toFixed(1)} hours`}
                    className="group flex h-full flex-col items-center justify-end gap-2 focus:outline-none"
                  >
                    <span className="font-mono-tabular text-[11px] font-medium text-[var(--fs-text)] transition-opacity">
                      {item.hours > 0 ? `${item.hours.toFixed(1)}h` : '0h'}
                    </span>

                    <div className="flex h-[144px] w-full max-w-[54px] items-end justify-center">
                      <motion.div
                        initial={{ scaleY: 0 }}
                        animate={{ scaleY: 1 }}
                        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                        style={{
                          height: `${pct}%`,
                          backgroundColor: item.color,
                          transformOrigin: 'bottom',
                        }}
                        className={`w-full rounded-t-md transition-opacity duration-150 ${
                          hoveredSubject && !isHovered ? 'opacity-45' : 'opacity-100'
                        }`}
                      />
                    </div>

                    <span className="w-full truncate text-center text-xs font-medium text-[var(--fs-text-muted)] group-hover:text-[var(--fs-text)]">
                      {item.subject}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
