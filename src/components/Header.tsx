import { motion } from 'motion/react';
import {
  BookOpen,
  CalendarRange,
  LayoutDashboard,
  Plus,
  Sparkles,
  Timer,
} from 'lucide-react';
import type { TabId } from '../types/study';

interface HeaderProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  onQuickLog: () => void;
}

const NAV_ITEMS: { id: TabId; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'sessions', label: 'Sessions', icon: BookOpen },
  { id: 'focus', label: 'Focus', icon: Timer },
  { id: 'planner', label: 'Planner', icon: CalendarRange },
  { id: 'insights', label: 'Coach', icon: Sparkles },
];

export function Header({ activeTab, onSelectTab, onQuickLog }: HeaderProps) {
  return (
    <>
      <header className="no-print border-b border-[var(--fs-border)] bg-[var(--fs-surface)]">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => onSelectTab('overview')}
            className="font-display flex shrink-0 items-center gap-2 text-lg font-bold tracking-tight text-[var(--fs-text)] whitespace-nowrap transition-opacity hover:opacity-85"
          >
            <span
              aria-hidden="true"
              className="inline-block h-2.5 w-2.5 rounded-[2px] bg-[var(--fs-accent)]"
            />
            <span>FlowState</span>
          </button>

          {/* Zone 2: 5 Single-Line Navigation Links (Desktop) */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onSelectTab(item.id)}
                  className={`relative py-5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ${
                    isActive
                      ? 'text-[var(--fs-text)]'
                      : 'text-[var(--fs-text-muted)] hover:text-[var(--fs-text)]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <motion.span
                      layoutId="desktop-nav-underline"
                      transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                      className="absolute inset-x-0 bottom-0 h-0.5 bg-[var(--fs-accent)]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="shrink-0">
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={onQuickLog}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[var(--fs-accent)] px-4 py-2 text-sm font-semibold text-[var(--fs-accent-ink)] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[var(--fs-accent-hover)]"
            >
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Log Session</span>
            </motion.button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="no-print fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-[var(--fs-border)] bg-[var(--fs-surface)]/95 backdrop-blur-md md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex min-h-[56px] flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-medium whitespace-nowrap transition-colors ${
                isActive
                  ? 'text-[var(--fs-accent-text)]'
                  : 'text-[var(--fs-text-muted)] hover:text-[var(--fs-text)]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
