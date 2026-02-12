'use client';

import { cn } from '../lib/utils';

export default function StatsCard({ label, value, icon, color = 'cyan', subtext }) {
  const colorClasses = {
    cyan: 'border-neon-cyan/30 text-neon-cyan',
    green: 'border-neon-green/30 text-neon-green',
    amber: 'border-neon-amber/30 text-neon-amber',
    red: 'border-neon-red/30 text-neon-red',
    purple: 'border-neon-purple/30 text-neon-purple',
  };

  return (
    <div className="glass-card p-4 border border-border-default hover:border-border-glow transition-all duration-200">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-text-secondary text-caption uppercase tracking-wider mb-1">{label}</p>
          <p className={cn('font-mono text-display', colorClasses[color])}>{value}</p>
          {subtext && <p className="text-text-tertiary text-caption mt-1">{subtext}</p>}
        </div>
        {icon && (
          <div className={cn('text-2xl opacity-60', colorClasses[color])}>
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}
