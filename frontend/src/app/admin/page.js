'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  fetchAdminStats,
  fetchAdminBookings,
  updateBookingStatus,
  fetchAdminSpaces,
  updateSpace,
  toggleSpaceAvailability,
  fetchAnalytics,
} from '../../lib/api';
import { cn, formatCurrency, formatDate, formatTime, formatDuration, getStatusColor, getStatusLabel } from '../../lib/utils';
import StatsCard from '../../components/StatsCard';
import StatusBadge from '../../components/StatusBadge';
import Modal from '../../components/Modal';
import EmptyState from '../../components/EmptyState';
import { SkeletonGrid, SkeletonTable } from '../../components/LoadingSkeleton';
import AdminAnalytics from '../../components/AdminAnalytics';

const TABS = [
  { key: 'bookings', label: 'Bookings' },
  { key: 'spaces', label: 'Spaces' },
  { key: 'analytics', label: 'Analytics' },
];

const STATUS_OPTIONS = [
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'checked_in', label: 'Checked In' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'no_show', label: 'No Show' },
];

const SPACE_TYPES = [
  { id: '1', name: 'Hot Desk' },
  { id: '2', name: 'Dedicated Desk' },
  { id: '3', name: 'Phone Booth' },
  { id: '4', name: 'Meeting Room' },
  { id: '5', name: 'Private Office' },
  { id: '6', name: 'Event Space' },
];

const ALL_AMENITIES = [
  { id: 1, name: 'External Monitor' },
  { id: 2, name: 'Standing Desk' },
  { id: 3, name: 'Whiteboard' },
  { id: 4, name: 'Video Conferencing' },
  { id: 5, name: 'Phone' },
  { id: 6, name: 'Printer Access' },
  { id: 7, name: 'Natural Light' },
  { id: 8, name: 'Power Outlets (4+)' },
  { id: 9, name: 'Lockable Storage' },
  { id: 10, name: 'Coffee Machine' },
];

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('bookings');

  // Stats
  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);

  // Bookings tab
  const [bookings, setBookings] = useState([]);
  const [bookingsLoading, setBookingsLoading] = useState(true);
  const [bookingFilters, setBookingFilters] = useState({
    status: '',
    floor: '',
    space_type: '',
    search: '',
  });
  const [updatingStatus, setUpdatingStatus] = useState(null);

  // Spaces tab
  const [spaces, setSpaces] = useState([]);
  const [spacesLoading, setSpacesLoading] = useState(true);
  const [editingSpace, setEditingSpace] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [savingSpace, setSavingSpace] = useState(false);

  // Load stats
  const loadStats = useCallback(async () => {
    try {
      const res = await fetchAdminStats();
      setStats(res?.data);
    } catch {
      // Stats load failed
    } finally {
      setStatsLoading(false);
    }
  }, []);

  // Load bookings
  const loadBookings = useCallback(async () => {
    try {
      const res = await fetchAdminBookings(bookingFilters);
      setBookings(res?.data || []);
    } catch {
      setBookings([]);
    } finally {
      setBookingsLoading(false);
    }
  }, [bookingFilters]);

  // Load spaces
  const loadSpaces = useCallback(async () => {
    try {
      const res = await fetchAdminSpaces();
      setSpaces(res?.data || []);
    } catch {
      setSpaces([]);
    } finally {
      setSpacesLoading(false);
    }
  }, []);

  // Initial loads
  useEffect(() => {
    loadStats();
    loadBookings();
    loadSpaces();
  }, [loadStats, loadBookings, loadSpaces]);

  // Reload bookings on filter change
  useEffect(() => {
    setBookingsLoading(true);
    loadBookings();
  }, [loadBookings]);

  // Polling every 15 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      if (!document.hidden) {
        loadStats();
        if (activeTab === 'bookings') loadBookings();
        if (activeTab === 'spaces') loadSpaces();
      }
    }, 15000);
    return () => clearInterval(interval);
  }, [loadStats, loadBookings, loadSpaces, activeTab]);

  // Handle status update
  const handleStatusUpdate = async (bookingId, newStatus) => {
    setUpdatingStatus(bookingId);
    try {
      await updateBookingStatus(bookingId, newStatus);
      await loadBookings();
      await loadStats();
    } catch (err) {
      alert(err.message || 'Failed to update status');
    } finally {
      setUpdatingStatus(null);
    }
  };

  // Handle space availability toggle
  const handleToggleAvailability = async (spaceId, currentlyAvailable) => {
    try {
      await toggleSpaceAvailability(spaceId, !currentlyAvailable);
      await loadSpaces();
    } catch (err) {
      alert(err.message || 'Failed to update space');
    }
  };

  // Handle space edit
  const handleEditSpace = (space) => {
    setEditingSpace(space);
    setEditForm({
      name: space.name,
      hourlyRate: space.hourlyRate,
      capacity: space.capacity,
      amenityIds: (space.amenities || []).map((a) => a.id),
    });
  };

  const handleSaveSpace = async () => {
    if (!editingSpace) return;
    setSavingSpace(true);
    try {
      await updateSpace(editingSpace.id, editForm);
      setEditingSpace(null);
      await loadSpaces();
    } catch (err) {
      alert(err.message || 'Failed to save space');
    } finally {
      setSavingSpace(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Mobile warning */}
      <div className="lg:hidden glass-card p-8 text-center">
        <h2 className="font-heading text-heading text-neon-amber mb-2">Desktop Required</h2>
        <p className="text-text-secondary">
          The admin dashboard is optimized for desktop screens (1024px+). Please use a larger screen.
        </p>
      </div>

      <div className="hidden lg:block">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="font-heading text-display neon-text-cyan">Admin Dashboard</h1>
            <p className="text-text-secondary text-body-lg">Manage bookings, spaces, and analytics</p>
          </div>
        </div>

        {/* Quick Stats Bar */}
        <div className="grid grid-cols-5 gap-4 mb-6">
          {statsLoading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="glass-card p-4"><div className="shimmer h-12 rounded" /></div>
            ))
          ) : (
            <>
              <StatsCard
                label="Active Now"
                value={stats?.activeBookingsNow ?? 0}
                color="green"
              />
              <StatsCard
                label="Today's Bookings"
                value={stats?.totalBookingsToday ?? 0}
                color="cyan"
              />
              <StatsCard
                label="Revenue Today"
                value={formatCurrency(stats?.revenueToday ?? 0)}
                color="amber"
              />
              <StatsCard
                label="Occupancy"
                value={`${(stats?.occupancyRate ?? 0).toFixed(1)}%`}
                color="purple"
                subtext={`of ${stats?.totalAvailableSpaces ?? 32} spaces`}
              />
              <StatsCard
                label="Avg Duration"
                value={formatDuration(stats?.avgDurationHours ?? 0)}
                color="cyan"
              />
            </>
          )}
        </div>

        {/* Tab navigation */}
        <div className="flex border-b border-border-default mb-6">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                'relative px-6 py-3 text-body font-medium transition-colors',
                activeTab === tab.key
                  ? 'text-neon-cyan'
                  : 'text-text-secondary hover:text-text-primary'
              )}
            >
              {tab.label}
              {activeTab === tab.key && (
                <span className="absolute bottom-0 left-2 right-2 h-0.5 bg-neon-cyan shadow-glow-cyan rounded-full" />
              )}
            </button>
          ))}
        </div>

        {/* ── BOOKINGS TAB ─────────────────────────────────────────── */}
        {activeTab === 'bookings' && (
          <div className="animate-fade-in">
            {/* Filters */}
            <div className="flex flex-wrap gap-3 mb-4">
              <input
                type="text"
                placeholder="Search by ref or guest name..."
                value={bookingFilters.search}
                onChange={(e) =>
                  setBookingFilters((f) => ({ ...f, search: e.target.value }))
                }
                className="input-field w-64 text-body-sm"
              />
              <select
                value={bookingFilters.status}
                onChange={(e) =>
                  setBookingFilters((f) => ({ ...f, status: e.target.value }))
                }
                className="select-field w-auto text-body-sm"
              >
                <option value="">All Statuses</option>
                {STATUS_OPTIONS.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
              <select
                value={bookingFilters.floor}
                onChange={(e) =>
                  setBookingFilters((f) => ({ ...f, floor: e.target.value }))
                }
                className="select-field w-auto text-body-sm"
              >
                <option value="">All Floors</option>
                <option value="1">Floor 1 - The Grid</option>
                <option value="2">Floor 2 - The Vault</option>
              </select>
              <select
                value={bookingFilters.space_type}
                onChange={(e) =>
                  setBookingFilters((f) => ({ ...f, space_type: e.target.value }))
                }
                className="select-field w-auto text-body-sm"
              >
                <option value="">All Types</option>
                {SPACE_TYPES.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>

            {/* Bookings table */}
            {bookingsLoading ? (
              <SkeletonTable rows={5} cols={8} />
            ) : bookings.length === 0 ? (
              <EmptyState
                title="No bookings found"
                description="No bookings match your current filters."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-body-sm">
                  <thead>
                    <tr className="border-b border-border-default text-text-secondary">
                      <th className="text-left py-3 px-3 font-medium">Reference</th>
                      <th className="text-left py-3 px-3 font-medium">Guest</th>
                      <th className="text-left py-3 px-3 font-medium">Space</th>
                      <th className="text-left py-3 px-3 font-medium">Date / Time</th>
                      <th className="text-left py-3 px-3 font-medium">Duration</th>
                      <th className="text-right py-3 px-3 font-medium">Total</th>
                      <th className="text-left py-3 px-3 font-medium">Status</th>
                      <th className="text-left py-3 px-3 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bookings.map((booking) => (
                      <tr
                        key={booking.id}
                        className="border-b border-border-default/50 hover:bg-bg-tertiary/30 transition-colors"
                      >
                        <td className="py-3 px-3 font-mono text-neon-cyan text-caption">
                          {booking.bookingRef}
                        </td>
                        <td className="py-3 px-3">
                          <div>
                            <p className="text-text-primary font-medium">{booking.guestName}</p>
                            <p className="text-text-tertiary text-caption">{booking.guestEmail}</p>
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <p className="text-text-primary">{booking.space?.name}</p>
                          <p className="text-text-tertiary text-caption">
                            {booking.space?.spaceType} &middot; {booking.space?.floor}
                          </p>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <p className="text-text-primary">{formatDate(booking.date + 'T00:00:00')}</p>
                          <p className="text-text-tertiary text-caption">
                            {formatTime(booking.startTime)} -- {formatTime(booking.endTime)}
                          </p>
                        </td>
                        <td className="py-3 px-3 font-mono text-caption">
                          {formatDuration(booking.durationHours)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-neon-cyan">
                          {formatCurrency(booking.totalPrice)}
                        </td>
                        <td className="py-3 px-3">
                          <StatusBadge status={booking.status} />
                        </td>
                        <td className="py-3 px-3">
                          <select
                            value={booking.status}
                            onChange={(e) => handleStatusUpdate(booking.id, e.target.value)}
                            disabled={updatingStatus === booking.id}
                            className="select-field w-auto text-caption py-1"
                          >
                            {STATUS_OPTIONS.map((s) => (
                              <option key={s.value} value={s.value}>{s.label}</option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ── SPACES TAB ───────────────────────────────────────────── */}
        {activeTab === 'spaces' && (
          <div className="animate-fade-in">
            {spacesLoading ? (
              <SkeletonTable rows={8} cols={7} />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-body-sm">
                  <thead>
                    <tr className="border-b border-border-default text-text-secondary">
                      <th className="text-left py-3 px-3 font-medium">Name</th>
                      <th className="text-left py-3 px-3 font-medium">Type</th>
                      <th className="text-left py-3 px-3 font-medium">Floor</th>
                      <th className="text-center py-3 px-3 font-medium">Capacity</th>
                      <th className="text-right py-3 px-3 font-medium">Rate/hr</th>
                      <th className="text-left py-3 px-3 font-medium">Amenities</th>
                      <th className="text-center py-3 px-3 font-medium">Status</th>
                      <th className="text-left py-3 px-3 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {spaces.map((space) => (
                      <tr
                        key={space.id}
                        className={cn(
                          'border-b border-border-default/50 hover:bg-bg-tertiary/30 transition-colors',
                          !space.isAvailable && 'opacity-60'
                        )}
                      >
                        <td className="py-3 px-3 font-medium text-text-primary">{space.name}</td>
                        <td className="py-3 px-3">
                          <span className="px-2 py-0.5 rounded-pill text-caption bg-neon-cyan/10 text-neon-cyan border border-neon-cyan/20">
                            {space.spaceType?.name}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-text-secondary">
                          {space.floor?.name}
                        </td>
                        <td className="py-3 px-3 text-center font-mono">{space.capacity}</td>
                        <td className="py-3 px-3 text-right font-mono text-neon-cyan">
                          {formatCurrency(space.hourlyRate)}
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex flex-wrap gap-1 max-w-xs">
                            {(space.amenities || []).slice(0, 3).map((a) => (
                              <span key={a.id} className="px-1.5 py-0.5 rounded text-[11px] bg-bg-tertiary text-text-tertiary border border-border-default">
                                {a.name}
                              </span>
                            ))}
                            {(space.amenities || []).length > 3 && (
                              <span className="text-[11px] text-text-tertiary">
                                +{space.amenities.length - 3}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-center">
                          <button
                            onClick={() => handleToggleAvailability(space.id, space.isAvailable)}
                            className={cn(
                              'relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-200',
                              space.isAvailable ? 'bg-neon-green/30' : 'bg-neon-red/30'
                            )}
                            title={space.isAvailable ? 'Active -- click to set maintenance' : 'Maintenance -- click to activate'}
                          >
                            <span
                              className={cn(
                                'inline-block h-4 w-4 transform rounded-full transition-transform duration-200',
                                space.isAvailable
                                  ? 'translate-x-6 bg-neon-green'
                                  : 'translate-x-1 bg-neon-red'
                              )}
                            />
                          </button>
                        </td>
                        <td className="py-3 px-3">
                          <button
                            onClick={() => handleEditSpace(space)}
                            className="text-neon-cyan text-caption hover:underline"
                          >
                            Edit
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ── ANALYTICS TAB ────────────────────────────────────────── */}
        {activeTab === 'analytics' && <AdminAnalytics />}
      </div>

      {/* Space Edit Modal */}
      <Modal
        isOpen={!!editingSpace}
        onClose={() => setEditingSpace(null)}
        title={`Edit: ${editingSpace?.name}`}
        maxWidth="max-w-xl"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-body-sm text-text-secondary mb-1">Name</label>
            <input
              type="text"
              value={editForm.name || ''}
              onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
              className="input-field"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-body-sm text-text-secondary mb-1">Hourly Rate ($)</label>
              <input
                type="number"
                step="0.01"
                min="1"
                value={editForm.hourlyRate || ''}
                onChange={(e) => setEditForm((f) => ({ ...f, hourlyRate: parseFloat(e.target.value) }))}
                className="input-field font-mono"
              />
            </div>
            <div>
              <label className="block text-body-sm text-text-secondary mb-1">Capacity</label>
              <input
                type="number"
                min="1"
                max="50"
                value={editForm.capacity || ''}
                onChange={(e) => setEditForm((f) => ({ ...f, capacity: parseInt(e.target.value) }))}
                className="input-field font-mono"
              />
            </div>
          </div>
          <div>
            <label className="block text-body-sm text-text-secondary mb-2">Amenities</label>
            <div className="grid grid-cols-2 gap-1.5 max-h-48 overflow-y-auto">
              {ALL_AMENITIES.map((amenity) => (
                <label key={amenity.id} className="flex items-center gap-2 p-1.5 rounded hover:bg-bg-tertiary cursor-pointer">
                  <input
                    type="checkbox"
                    checked={(editForm.amenityIds || []).includes(amenity.id)}
                    onChange={() => {
                      setEditForm((f) => {
                        const ids = f.amenityIds || [];
                        return {
                          ...f,
                          amenityIds: ids.includes(amenity.id)
                            ? ids.filter((id) => id !== amenity.id)
                            : [...ids, amenity.id],
                        };
                      });
                    }}
                    className="rounded border-border-default bg-bg-secondary text-neon-cyan w-3.5 h-3.5"
                  />
                  <span className="text-caption text-text-secondary">{amenity.name}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button onClick={() => setEditingSpace(null)} className="btn-ghost">Cancel</button>
            <button onClick={handleSaveSpace} disabled={savingSpace} className="btn-primary">
              {savingSpace ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
