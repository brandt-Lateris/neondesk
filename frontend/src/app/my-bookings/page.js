'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { fetchSessionBookings, cancelBooking } from '../../lib/api';
import { formatCurrency, formatDate, formatTime, formatDuration } from '../../lib/utils';
import StatusStepper from '../../components/StatusStepper';
import Modal from '../../components/Modal';
import EmptyState from '../../components/EmptyState';
import { SkeletonGrid } from '../../components/LoadingSkeleton';

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const loadBookings = useCallback(async () => {
    const sessionId = typeof window !== 'undefined'
      ? localStorage.getItem('neondesk_session_id')
      : null;

    if (!sessionId) {
      setLoading(false);
      setBookings([]);
      return;
    }

    try {
      const res = await fetchSessionBookings(sessionId);
      setBookings(res?.data || []);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  // Poll every 15 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      if (!document.hidden) loadBookings();
    }, 15000);
    return () => clearInterval(interval);
  }, [loadBookings]);

  const handleCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await cancelBooking(cancelTarget.id);
      setCancelTarget(null);
      await loadBookings();
    } catch (err) {
      alert(err.message || 'Failed to cancel booking');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="font-heading text-display neon-text-cyan mb-2">My Bookings</h1>
      <p className="text-text-secondary text-body-lg mb-8">
        View and manage your bookings for this session.
      </p>

      {/* Error */}
      {error && (
        <div className="glass-card border border-neon-red/30 p-4 mb-6 text-neon-red text-body-sm">
          Failed to load bookings: {error}
          <button onClick={loadBookings} className="ml-3 underline hover:no-underline">Retry</button>
        </div>
      )}

      {/* Loading */}
      {loading && <SkeletonGrid count={2} />}

      {/* Empty state */}
      {!loading && !error && bookings.length === 0 && (
        <EmptyState
          title="No bookings yet"
          description="You haven't made any bookings yet. Browse available spaces to get started!"
          actionLabel="Browse Spaces"
          actionHref="/"
        />
      )}

      {/* Bookings list */}
      {!loading && bookings.length > 0 && (
        <div className="space-y-4">
          {bookings.map((booking) => (
            <div key={booking.id} className="glass-card p-5 animate-fade-in">
              <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
                <div>
                  <p className="font-mono text-body-sm text-neon-cyan mb-1">{booking.bookingRef}</p>
                  <h3 className="font-heading text-subheading text-text-primary">
                    {booking.space?.name || 'Space'}
                  </h3>
                  <p className="text-text-secondary text-body-sm">
                    {booking.space?.spaceType} &middot; {booking.space?.floor}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-mono text-heading text-neon-cyan">
                    {formatCurrency(booking.totalPrice)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-body-sm mb-4">
                <div>
                  <p className="text-text-tertiary text-caption">Date</p>
                  <p className="text-text-primary">{formatDate(booking.date + 'T00:00:00')}</p>
                </div>
                <div>
                  <p className="text-text-tertiary text-caption">Time</p>
                  <p className="text-text-primary">
                    {formatTime(booking.startTime)} -- {formatTime(booking.endTime)}
                  </p>
                </div>
                <div>
                  <p className="text-text-tertiary text-caption">Duration</p>
                  <p className="text-text-primary">{formatDuration(booking.durationHours)}</p>
                </div>
              </div>

              {/* Status stepper */}
              <div className="mb-4 overflow-x-auto">
                <StatusStepper status={booking.status} compact />
              </div>

              {/* Actions */}
              <div className="flex justify-between items-center pt-3 border-t border-border-default">
                <Link
                  href={`/booking/${booking.id}`}
                  className="text-body-sm text-neon-cyan hover:underline"
                >
                  View Details
                </Link>
                {booking.status === 'confirmed' && (
                  <button
                    onClick={() => setCancelTarget(booking)}
                    className="btn-danger text-body-sm py-1.5 px-3"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Cancel confirmation modal */}
      <Modal
        isOpen={!!cancelTarget}
        onClose={() => setCancelTarget(null)}
        title="Cancel Booking"
      >
        <p className="text-text-secondary text-body-sm mb-4">
          Are you sure you want to cancel this booking?
        </p>
        {cancelTarget && (
          <div className="bg-bg-tertiary rounded-card p-3 mb-4 text-body-sm">
            <p className="text-text-primary font-medium">{cancelTarget.space?.name}</p>
            <p className="text-text-secondary">
              {formatDate(cancelTarget.date + 'T00:00:00')} &middot;{' '}
              {formatTime(cancelTarget.startTime)} -- {formatTime(cancelTarget.endTime)}
            </p>
            <p className="font-mono text-neon-cyan">{cancelTarget.bookingRef}</p>
          </div>
        )}
        <div className="flex justify-end gap-3">
          <button
            onClick={() => setCancelTarget(null)}
            className="btn-ghost"
            disabled={cancelling}
          >
            Keep Booking
          </button>
          <button
            onClick={handleCancel}
            disabled={cancelling}
            className="btn-danger"
          >
            {cancelling ? 'Cancelling...' : 'Yes, Cancel'}
          </button>
        </div>
      </Modal>
    </div>
  );
}
