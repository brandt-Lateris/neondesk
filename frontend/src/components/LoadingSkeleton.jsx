'use client';

import { cn } from '../lib/utils';

export function SkeletonLine({ className }) {
  return <div className={cn('shimmer rounded h-4', className)} />;
}

export function SkeletonCard() {
  return (
    <div className="glass-card p-5 space-y-4 animate-fade-in">
      <div className="flex items-center gap-3">
        <div className="shimmer rounded-pill w-20 h-6" />
        <div className="shimmer rounded-pill w-16 h-6" />
      </div>
      <SkeletonLine className="w-3/4 h-5" />
      <SkeletonLine className="w-1/2" />
      <div className="flex gap-2">
        <div className="shimmer rounded-pill w-14 h-5" />
        <div className="shimmer rounded-pill w-14 h-5" />
        <div className="shimmer rounded-pill w-14 h-5" />
      </div>
      <div className="flex items-center justify-between pt-2">
        <SkeletonLine className="w-20 h-6" />
        <div className="shimmer rounded-button w-24 h-9" />
      </div>
    </div>
  );
}

export function SkeletonGrid({ count = 6 }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} />
      ))}
    </div>
  );
}

export function SkeletonTable({ rows = 5, cols = 6 }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex gap-4 items-center p-3 glass-card">
          {Array.from({ length: cols }).map((_, j) => (
            <SkeletonLine key={j} className={j === 0 ? 'w-24' : 'flex-1'} />
          ))}
        </div>
      ))}
    </div>
  );
}

export default function LoadingSkeleton({ type = 'grid', ...props }) {
  switch (type) {
    case 'grid':
      return <SkeletonGrid {...props} />;
    case 'table':
      return <SkeletonTable {...props} />;
    case 'card':
      return <SkeletonCard />;
    case 'line':
      return <SkeletonLine {...props} />;
    default:
      return <SkeletonGrid {...props} />;
  }
}
