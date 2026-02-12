'use client';

import Link from 'next/link';

export default function EmptyState({
  icon,
  title = 'No results found',
  description,
  actionLabel,
  actionHref,
  onAction,
}) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center animate-fade-in">
      {icon ? (
        <div className="text-4xl mb-4">{icon}</div>
      ) : (
        <div className="w-16 h-16 rounded-full bg-bg-tertiary border border-border-default flex items-center justify-center mb-4">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-text-tertiary">
            <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      )}
      <h3 className="font-heading text-subheading text-text-primary mb-2">{title}</h3>
      {description && (
        <p className="text-text-secondary text-body-sm max-w-md mb-6">{description}</p>
      )}
      {actionLabel && actionHref && (
        <Link href={actionHref} className="btn-primary text-body-sm">
          {actionLabel}
        </Link>
      )}
      {actionLabel && onAction && !actionHref && (
        <button onClick={onAction} className="btn-primary text-body-sm">
          {actionLabel}
        </button>
      )}
    </div>
  );
}
