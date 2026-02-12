'use client';

import Link from 'next/link';
import { cn, formatCurrency, getAmenityIcon } from '../lib/utils';

const statusConfig = {
  available: { dot: 'bg-neon-green pulse-available', label: 'Available', textClass: 'text-neon-green' },
  upcoming: { dot: 'bg-neon-amber', label: 'Upcoming', textClass: 'text-neon-amber' },
  occupied: { dot: 'bg-neon-red', label: 'Occupied', textClass: 'text-neon-red' },
  maintenance: { dot: 'bg-grey-muted', label: 'Maintenance', textClass: 'text-grey-muted' },
};

export default function SpaceCard({ space }) {
  const status = statusConfig[space.currentStatus] || statusConfig.available;
  const isMaintenance = space.currentStatus === 'maintenance';

  return (
    <Link
      href={isMaintenance ? '#' : `/book/${space.id}`}
      className={cn(
        'glass-card glass-card-hover p-5 block transition-all duration-200',
        isMaintenance && 'opacity-50 cursor-not-allowed pointer-events-none'
      )}
    >
      {/* Top row: type badge + floor badge */}
      <div className="flex items-center gap-2 mb-3">
        <span className="px-2.5 py-0.5 rounded-pill text-caption font-medium bg-neon-cyan/15 text-neon-cyan border border-neon-cyan/30">
          {space.spaceType?.name || 'Space'}
        </span>
        <span className="px-2.5 py-0.5 rounded-pill text-caption font-medium bg-bg-tertiary text-text-secondary border border-border-default">
          {space.floor?.name || `Floor ${space.floor?.floorNumber}`}
        </span>
      </div>

      {/* Space name */}
      <h3 className="font-heading text-subheading text-text-primary mb-1 truncate">
        {space.name}
      </h3>

      {/* Capacity */}
      <p className="text-text-secondary text-body-sm mb-3 flex items-center gap-1">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-text-tertiary">
          <path d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="9" cy="7" r="4" strokeLinecap="round" strokeLinejoin="round" />
          {space.capacity > 1 && (
            <>
              <path d="M22 21v-2a4 4 0 00-3-3.87" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M16 3.13a4 4 0 010 7.75" strokeLinecap="round" strokeLinejoin="round" />
            </>
          )}
        </svg>
        <span>{space.capacity} {space.capacity === 1 ? 'person' : 'people'}</span>
      </p>

      {/* Amenities */}
      <div className="flex flex-wrap gap-1.5 mb-4">
        {(space.amenities || []).slice(0, 5).map((amenity) => (
          <span
            key={amenity.id}
            className="px-2 py-0.5 rounded-pill text-caption bg-bg-tertiary text-text-secondary border border-border-default"
            title={amenity.name}
          >
            {getAmenityIcon(amenity.icon)} {amenity.name}
          </span>
        ))}
        {(space.amenities || []).length > 5 && (
          <span className="px-2 py-0.5 rounded-pill text-caption bg-bg-tertiary text-text-tertiary border border-border-default">
            +{space.amenities.length - 5} more
          </span>
        )}
      </div>

      {/* Bottom row: price + availability */}
      <div className="flex items-center justify-between pt-3 border-t border-border-default">
        <span className="font-mono text-heading text-neon-cyan">
          {formatCurrency(space.hourlyRate)}
          <span className="text-caption text-text-tertiary font-body">/hr</span>
        </span>
        <div className="flex items-center gap-1.5">
          <span className={cn('w-2 h-2 rounded-full', status.dot)} />
          <span className={cn('text-caption font-medium', status.textClass)}>
            {status.label}
          </span>
        </div>
      </div>
    </Link>
  );
}
