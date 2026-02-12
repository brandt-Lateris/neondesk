'use client';

import { cn, getStatusColor, getStatusLabel } from '../lib/utils';

export default function StatusBadge({ status, size = 'sm' }) {
  const colors = getStatusColor(status);
  const label = getStatusLabel(status);

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-pill font-medium',
        colors.bg,
        colors.text,
        size === 'sm' && 'px-2.5 py-0.5 text-caption',
        size === 'md' && 'px-3 py-1 text-body-sm',
        size === 'lg' && 'px-4 py-1.5 text-body'
      )}
    >
      <span className={cn('w-1.5 h-1.5 rounded-full', colors.dot)} />
      {label}
    </span>
  );
}
