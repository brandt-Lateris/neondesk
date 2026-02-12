'use client';

import { useState, useEffect, useCallback } from 'react';
import { fetchSpaces } from '../lib/api';
import SpaceCard from '../components/SpaceCard';
import FilterBar from '../components/FilterBar';
import { SkeletonGrid } from '../components/LoadingSkeleton';
import EmptyState from '../components/EmptyState';

export default function BrowseSpacesPage() {
  const [spaces, setSpaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filter state
  const [search, setSearch] = useState('');
  const [selectedTypes, setSelectedTypes] = useState([]);
  const [selectedFloors, setSelectedFloors] = useState([]);
  const [selectedAmenities, setSelectedAmenities] = useState([]);
  const [sort, setSort] = useState('name');
  const [availableNow, setAvailableNow] = useState(false);

  const loadSpaces = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const filters = {};
      if (search) filters.search = search;
      if (selectedTypes.length > 0) filters.type = selectedTypes.join(',');
      if (selectedFloors.length > 0) filters.floor = selectedFloors.join(',');
      if (selectedAmenities.length > 0) filters.amenities = selectedAmenities.join(',');
      if (sort && sort !== 'name') filters.sort = sort;
      if (availableNow) filters.available_now = 'true';

      const res = await fetchSpaces(filters);
      setSpaces(res?.data || []);
    } catch (err) {
      setError(err.message);
      setSpaces([]);
    } finally {
      setLoading(false);
    }
  }, [search, selectedTypes, selectedFloors, selectedAmenities, sort, availableNow]);

  useEffect(() => {
    const timeout = setTimeout(loadSpaces, 150);
    return () => clearTimeout(timeout);
  }, [loadSpaces]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Hero section */}
      <div className="text-center mb-10">
        <h1 className="font-heading text-display neon-text-cyan mb-3">
          Find Your Perfect Workspace
        </h1>
        <p className="text-text-secondary text-body-lg max-w-2xl mx-auto">
          Browse 32 premium co-working spaces across two floors. From hot desks to private offices,
          find the space that fits your work style.
        </p>
      </div>

      {/* Filters */}
      <div className="mb-8">
        <FilterBar
          search={search}
          onSearchChange={setSearch}
          selectedTypes={selectedTypes}
          onTypesChange={setSelectedTypes}
          selectedFloors={selectedFloors}
          onFloorsChange={setSelectedFloors}
          selectedAmenities={selectedAmenities}
          onAmenitiesChange={setSelectedAmenities}
          sort={sort}
          onSortChange={setSort}
          availableNow={availableNow}
          onAvailableNowChange={setAvailableNow}
        />
      </div>

      {/* Results count */}
      {!loading && spaces.length > 0 && (
        <p className="text-text-secondary text-body-sm mb-4">
          Showing {spaces.length} space{spaces.length !== 1 ? 's' : ''}
        </p>
      )}

      {/* Error state */}
      {error && (
        <div className="glass-card border border-neon-red/30 p-4 mb-6 text-neon-red text-body-sm">
          Failed to load spaces: {error}
          <button onClick={loadSpaces} className="ml-3 underline hover:no-underline">
            Retry
          </button>
        </div>
      )}

      {/* Loading state */}
      {loading && <SkeletonGrid count={6} />}

      {/* Empty state */}
      {!loading && !error && spaces.length === 0 && (
        <EmptyState
          title="No spaces match your search"
          description="Try adjusting your filters or search terms to find available spaces."
          actionLabel="Clear all filters"
          onAction={() => {
            setSearch('');
            setSelectedTypes([]);
            setSelectedFloors([]);
            setSelectedAmenities([]);
            setSort('name');
            setAvailableNow(false);
          }}
        />
      )}

      {/* Space grid */}
      {!loading && spaces.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-fade-in">
          {spaces.map((space) => (
            <SpaceCard key={space.id} space={space} />
          ))}
        </div>
      )}
    </div>
  );
}
