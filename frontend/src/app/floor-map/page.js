'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { fetchFloorMap } from '../../lib/api';
import FloorMap from '../../components/FloorMap';
import { cn, formatCurrency, getAvailabilityColor } from '../../lib/utils';
import { SkeletonGrid } from '../../components/LoadingSkeleton';

const FLOORS = [
  { id: 1, name: 'The Grid', label: 'Floor 1 -- The Grid' },
  { id: 2, name: 'The Vault', label: 'Floor 2 -- The Vault' },
];

export default function FloorMapPage() {
  const router = useRouter();
  const [activeFloor, setActiveFloor] = useState(1);
  const [spaces, setSpaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showMobileMap, setShowMobileMap] = useState(false);

  const loadFloorData = useCallback(async () => {
    try {
      setError(null);
      const res = await fetchFloorMap(activeFloor);
      setSpaces(res?.data?.spaces || []);
    } catch (err) {
      setError(err.message);
      setSpaces([]);
    } finally {
      setLoading(false);
    }
  }, [activeFloor]);

  // Initial load
  useEffect(() => {
    setLoading(true);
    loadFloorData();
  }, [loadFloorData]);

  // Polling every 15 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      if (!document.hidden) {
        loadFloorData();
      }
    }, 15000);
    return () => clearInterval(interval);
  }, [loadFloorData]);

  const statusConfig = {
    available: { dot: 'bg-neon-green', textClass: 'text-neon-green', label: 'Available' },
    upcoming: { dot: 'bg-neon-amber', textClass: 'text-neon-amber', label: 'Upcoming' },
    occupied: { dot: 'bg-neon-red', textClass: 'text-neon-red', label: 'Occupied' },
    maintenance: { dot: 'bg-grey-muted', textClass: 'text-grey-muted', label: 'Maintenance' },
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="text-center mb-8">
        <h1 className="font-heading text-display neon-text-cyan mb-2">
          Interactive Floor Map
        </h1>
        <p className="text-text-secondary text-body-lg">
          Explore our two-floor facility and find your ideal workspace.
        </p>
      </div>

      {/* Floor Tabs */}
      <div className="flex justify-center mb-8">
        <div className="inline-flex bg-bg-secondary rounded-card border border-border-default p-1">
          {FLOORS.map((floor) => (
            <button
              key={floor.id}
              onClick={() => setActiveFloor(floor.id)}
              className={cn(
                'relative px-6 py-2.5 rounded-button text-body-sm font-medium transition-all duration-200',
                activeFloor === floor.id
                  ? 'text-neon-cyan bg-bg-tertiary'
                  : 'text-text-secondary hover:text-text-primary'
              )}
            >
              {floor.label}
              {activeFloor === floor.id && (
                <span className="absolute bottom-0 left-3 right-3 h-0.5 bg-neon-cyan shadow-glow-cyan rounded-full" />
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="glass-card border border-neon-red/30 p-4 mb-6 text-neon-red text-body-sm">
          Failed to load floor data: {error}
          <button onClick={loadFloorData} className="ml-3 underline hover:no-underline">Retry</button>
        </div>
      )}

      {/* Loading */}
      {loading && <SkeletonGrid count={3} />}

      {/* Desktop SVG Map */}
      {!loading && (
        <div className="hidden md:block glass-card p-6">
          <FloorMap floorId={activeFloor} spaces={spaces} />
        </div>
      )}

      {/* Mobile List View */}
      {!loading && (
        <div className="md:hidden">
          {/* Full map overlay for landscape */}
          {showMobileMap && (
            <div className="fixed inset-0 z-50 bg-bg-primary p-4 overflow-auto">
              <div className="flex justify-between items-center mb-4">
                <h2 className="font-heading text-heading text-text-primary">
                  {FLOORS.find((f) => f.id === activeFloor)?.label}
                </h2>
                <button onClick={() => setShowMobileMap(false)} className="btn-secondary text-body-sm">
                  Close Map
                </button>
              </div>
              <div className="overflow-x-auto" style={{ minWidth: '800px' }}>
                <FloorMap floorId={activeFloor} spaces={spaces} />
              </div>
            </div>
          )}

          {/* View Full Map button */}
          <button
            onClick={() => setShowMobileMap(true)}
            className="w-full btn-secondary mb-4 text-body-sm"
          >
            View Full Map (Landscape)
          </button>

          {/* Space list */}
          <div className="space-y-2">
            {spaces.map((space) => {
              const status = statusConfig[space.currentStatus] || statusConfig.available;
              const isMaintenance = space.currentStatus === 'maintenance';

              return (
                <button
                  key={space.id}
                  onClick={() => !isMaintenance && router.push(`/book/${space.id}`)}
                  className={cn(
                    'w-full glass-card p-4 flex items-center gap-4 text-left transition-all duration-200',
                    !isMaintenance && 'glass-card-hover',
                    isMaintenance && 'opacity-50 cursor-not-allowed'
                  )}
                >
                  <span className={cn('w-3 h-3 rounded-full flex-shrink-0', status.dot,
                    space.currentStatus === 'available' && 'pulse-available'
                  )} />
                  <div className="flex-1 min-w-0">
                    <p className="font-heading text-body-sm font-semibold text-text-primary truncate">
                      {space.name}
                    </p>
                    <p className="text-caption text-text-secondary">
                      {space.spaceType?.name} &middot; Cap: {space.capacity}
                    </p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="font-mono text-body-sm text-neon-cyan">
                      {formatCurrency(space.hourlyRate)}/hr
                    </p>
                    <p className={cn('text-caption font-medium', status.textClass)}>
                      {status.label}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
