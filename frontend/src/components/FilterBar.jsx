'use client';

import { cn } from '../lib/utils';

const SPACE_TYPES = [
  { id: '1', name: 'Hot Desk' },
  { id: '2', name: 'Dedicated Desk' },
  { id: '3', name: 'Phone Booth' },
  { id: '4', name: 'Meeting Room' },
  { id: '5', name: 'Private Office' },
  { id: '6', name: 'Event Space' },
];

const AMENITIES = [
  { id: '1', name: 'External Monitor' },
  { id: '2', name: 'Standing Desk' },
  { id: '3', name: 'Whiteboard' },
  { id: '4', name: 'Video Conferencing' },
  { id: '5', name: 'Phone' },
  { id: '6', name: 'Printer Access' },
  { id: '7', name: 'Natural Light' },
  { id: '8', name: 'Power Outlets (4+)' },
  { id: '9', name: 'Lockable Storage' },
  { id: '10', name: 'Coffee Machine' },
];

const FLOORS = [
  { id: '1', name: 'Floor 1 - The Grid' },
  { id: '2', name: 'Floor 2 - The Vault' },
];

const SORT_OPTIONS = [
  { value: 'name', label: 'Name (A-Z)' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'capacity', label: 'Capacity' },
];

export default function FilterBar({
  search,
  onSearchChange,
  selectedTypes,
  onTypesChange,
  selectedFloors,
  onFloorsChange,
  selectedAmenities,
  onAmenitiesChange,
  sort,
  onSortChange,
  availableNow,
  onAvailableNowChange,
}) {
  const toggleInArray = (arr, value) => {
    return arr.includes(value) ? arr.filter((v) => v !== value) : [...arr, value];
  };

  return (
    <div className="space-y-4">
      {/* Search bar */}
      <div className="relative">
        <svg
          className="absolute left-3 top-1/2 -translate-y-1/2 text-text-tertiary"
          width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
        >
          <circle cx="11" cy="11" r="8" />
          <path d="M21 21l-4.35-4.35" strokeLinecap="round" />
        </svg>
        <input
          type="text"
          placeholder="Search spaces by name, type, or amenity..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="input-field pl-10"
        />
      </div>

      {/* Filters row */}
      <div className="flex flex-wrap gap-3 items-center">
        {/* Type chips */}
        <div className="flex flex-wrap gap-1.5">
          {SPACE_TYPES.map((type) => (
            <button
              key={type.id}
              onClick={() => onTypesChange(toggleInArray(selectedTypes, type.id))}
              className={cn(
                'px-3 py-1 rounded-pill text-caption font-medium border transition-all duration-200',
                selectedTypes.includes(type.id)
                  ? 'bg-neon-cyan/15 text-neon-cyan border-neon-cyan/40'
                  : 'bg-bg-secondary text-text-secondary border-border-default hover:border-border-glow hover:text-text-primary'
              )}
            >
              {type.name}
            </button>
          ))}
        </div>

        {/* Floor filter */}
        <select
          value={selectedFloors.length === 1 ? selectedFloors[0] : ''}
          onChange={(e) => onFloorsChange(e.target.value ? [e.target.value] : [])}
          className="select-field w-auto text-caption"
        >
          <option value="">All Floors</option>
          {FLOORS.map((floor) => (
            <option key={floor.id} value={floor.id}>{floor.name}</option>
          ))}
        </select>

        {/* Amenity filter */}
        <div className="relative group">
          <button className="select-field w-auto text-caption flex items-center gap-2">
            Amenities
            {selectedAmenities.length > 0 && (
              <span className="bg-neon-cyan text-bg-primary rounded-full w-4 h-4 text-[10px] flex items-center justify-center font-bold">
                {selectedAmenities.length}
              </span>
            )}
          </button>
          <div className="absolute top-full left-0 mt-1 w-56 glass-card border border-border-default p-2 hidden group-hover:block z-20 max-h-64 overflow-y-auto">
            {AMENITIES.map((amenity) => (
              <label
                key={amenity.id}
                className="flex items-center gap-2 px-2 py-1.5 rounded cursor-pointer hover:bg-bg-tertiary transition-colors"
              >
                <input
                  type="checkbox"
                  checked={selectedAmenities.includes(amenity.id)}
                  onChange={() => onAmenitiesChange(toggleInArray(selectedAmenities, amenity.id))}
                  className="rounded border-border-default bg-bg-secondary text-neon-cyan focus:ring-neon-cyan/50 w-3.5 h-3.5"
                />
                <span className="text-caption text-text-secondary">{amenity.name}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Sort */}
        <select
          value={sort}
          onChange={(e) => onSortChange(e.target.value)}
          className="select-field w-auto text-caption"
        >
          {SORT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>

        {/* Available Now toggle */}
        <button
          onClick={() => onAvailableNowChange(!availableNow)}
          className={cn(
            'flex items-center gap-2 px-3 py-1.5 rounded-pill text-caption font-medium border transition-all duration-200',
            availableNow
              ? 'bg-neon-green/15 text-neon-green border-neon-green/40'
              : 'bg-bg-secondary text-text-secondary border-border-default hover:border-border-glow'
          )}
        >
          <span className={cn('w-2 h-2 rounded-full transition-colors', availableNow ? 'bg-neon-green pulse-available' : 'bg-text-tertiary')} />
          Available Now
        </button>

        {/* Clear filters */}
        {(search || selectedTypes.length > 0 || selectedFloors.length > 0 || selectedAmenities.length > 0 || sort !== 'name' || availableNow) && (
          <button
            onClick={() => {
              onSearchChange('');
              onTypesChange([]);
              onFloorsChange([]);
              onAmenitiesChange([]);
              onSortChange('name');
              onAvailableNowChange(false);
            }}
            className="text-caption text-text-tertiary hover:text-neon-red transition-colors"
          >
            Clear all
          </button>
        )}
      </div>
    </div>
  );
}
