'use client';

import { cn, getStatusColor } from '../lib/utils';

const STEPS = [
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'checked_in', label: 'Checked In' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'completed', label: 'Completed' },
];

const stepIndex = {
  confirmed: 0,
  checked_in: 1,
  in_progress: 2,
  completed: 3,
  cancelled: -1,
  no_show: -1,
};

export default function StatusStepper({ status, compact = false }) {
  const currentIdx = stepIndex[status] ?? -1;
  const isCancelled = status === 'cancelled';
  const isNoShow = status === 'no_show';

  if (isCancelled || isNoShow) {
    const colors = getStatusColor(status);
    return (
      <div className="flex items-center gap-2">
        <span className={cn('w-3 h-3 rounded-full', colors.dot)} />
        <span className={cn('font-medium text-body-sm', colors.text)}>
          {isCancelled ? 'Cancelled' : 'No Show'}
        </span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1">
      {STEPS.map((step, idx) => {
        const isPast = idx < currentIdx;
        const isCurrent = idx === currentIdx;
        const isFuture = idx > currentIdx;

        return (
          <div key={step.key} className="flex items-center">
            {/* Step circle */}
            <div
              className={cn(
                'flex items-center justify-center rounded-full transition-all duration-300',
                compact ? 'w-5 h-5' : 'w-7 h-7',
                isPast && 'bg-neon-cyan/30 border border-neon-cyan',
                isCurrent && 'bg-neon-cyan border border-neon-cyan shadow-glow-cyan',
                isFuture && 'bg-bg-tertiary border border-border-default'
              )}
            >
              {isPast && (
                <svg width={compact ? 10 : 14} height={compact ? 10 : 14} viewBox="0 0 14 14" fill="none">
                  <path d="M3 7l3 3 5-5" stroke="#00f0ff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
              {isCurrent && (
                <div className={cn('rounded-full bg-bg-primary', compact ? 'w-1.5 h-1.5' : 'w-2 h-2')} />
              )}
            </div>

            {/* Label (non-compact only) */}
            {!compact && (
              <span
                className={cn(
                  'ml-1.5 text-caption font-medium whitespace-nowrap',
                  isPast && 'text-neon-cyan/70',
                  isCurrent && 'text-neon-cyan',
                  isFuture && 'text-text-tertiary'
                )}
              >
                {step.label}
              </span>
            )}

            {/* Connector line */}
            {idx < STEPS.length - 1 && (
              <div
                className={cn(
                  'mx-1.5 h-0.5 rounded-full transition-all duration-300',
                  compact ? 'w-4' : 'w-8',
                  idx < currentIdx ? 'bg-neon-cyan' : 'bg-border-default'
                )}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
