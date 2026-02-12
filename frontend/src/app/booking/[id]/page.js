'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { fetchBooking } from '../../../lib/api';
import { formatCurrency, formatDate, formatTime, formatDuration } from '../../../lib/utils';
import StatusStepper from '../../../components/StatusStepper';
import { SkeletonCard } from '../../../components/LoadingSkeleton';

export default function BookingConfirmationPage() {
  const params = useParams();
  const bookingId = params.id;

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadBooking = useCallback(async () => {
    try {
      const res = await fetchBooking(bookingId);
      setBooking(res?.data);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [bookingId]);

  // Initial load
  useEffect(() => {
    loadBooking();
  }, [loadBooking]);

  // Poll every 15 seconds for status updates
  useEffect(() => {
    const interval = setInterval(() => {
      if (!document.hidden) {
        loadBooking();
      }
    }, 15000);
    return () => clearInterval(interval);
  }, [loadBooking]);

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-8">
        <SkeletonCard />
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-8 text-center">
        <div className="glass-card p-8">
          <h2 className="font-heading text-heading text-neon-red mb-2">Booking Not Found</h2>
          <p className="text-text-secondary mb-4">{error || 'This booking could not be loaded.'}</p>
          <Link href="/" className="btn-primary">Browse Spaces</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
      {/* Success header */}
      <div className="text-center mb-8 animate-fade-in">
        <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-neon-green/20 border-2 border-neon-green flex items-center justify-center shadow-glow-green">
          <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
            <path d="M8 16l6 6 10-10" stroke="#39ff14" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <h1 className="font-heading text-display text-text-primary mb-2">Booking Confirmed!</h1>
        <p className="font-mono text-heading text-neon-cyan">{booking.bookingRef}</p>
      </div>

      {/* Status tracker */}
      <div className="glass-card p-6 mb-6 animate-slide-in">
        <h2 className="font-heading text-body font-semibold text-text-primary mb-4">Booking Status</h2>
        <div className="flex justify-center">
          <StatusStepper status={booking.status} />
        </div>
      </div>

      {/* Booking details (receipt format) */}
      <div className="glass-card p-6 mb-6 animate-slide-in" style={{ animationDelay: '100ms' }}>
        <h2 className="font-heading text-body font-semibold text-text-primary mb-4">Booking Details</h2>

        <div className="space-y-3 text-body-sm">
          <div className="flex justify-between">
            <span className="text-text-secondary">Reference</span>
            <span className="font-mono text-neon-cyan">{booking.bookingRef}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-text-secondary">Space</span>
            <span className="text-text-primary font-medium">
              {booking.space?.name || 'Space'}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-text-secondary">Type</span>
            <span className="text-text-primary">{booking.space?.spaceType}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-text-secondary">Floor</span>
            <span className="text-text-primary">{booking.space?.floor}</span>
          </div>

          <div className="border-t border-border-default" />

          <div className="flex justify-between">
            <span className="text-text-secondary">Date</span>
            <span className="text-text-primary">{formatDate(booking.date + 'T00:00:00')}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-text-secondary">Time</span>
            <span className="text-text-primary">
              {formatTime(booking.startTime)} -- {formatTime(booking.endTime)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-text-secondary">Duration</span>
            <span className="text-text-primary">{formatDuration(booking.durationHours)}</span>
          </div>

          <div className="border-t border-border-default" />

          <div className="flex justify-between">
            <span className="text-text-secondary">Base Price</span>
            <span className="font-mono text-text-primary">{formatCurrency(booking.basePrice)}</span>
          </div>

          {booking.addons && booking.addons.length > 0 && (
            <>
              {booking.addons.map((addon, i) => (
                <div key={i} className="flex justify-between">
                  <span className="text-text-secondary">{addon.name}</span>
                  <span className="font-mono text-neon-amber">+{formatCurrency(addon.price)}</span>
                </div>
              ))}
              <div className="flex justify-between">
                <span className="text-text-secondary">Add-ons Subtotal</span>
                <span className="font-mono text-text-primary">{formatCurrency(booking.addonTotal)}</span>
              </div>
            </>
          )}

          {parseFloat(booking.discountAmount) > 0 && (
            <div className="flex justify-between">
              <span className="text-neon-green">
                Promo Discount {booking.promoCode && `(${booking.promoCode})`}
              </span>
              <span className="font-mono text-neon-green">-{formatCurrency(booking.discountAmount)}</span>
            </div>
          )}

          <div className="border-t border-border-default pt-2">
            <div className="flex justify-between">
              <span className="text-text-primary font-semibold text-body">Total Paid</span>
              <span className="font-mono text-heading text-neon-cyan">{formatCurrency(booking.totalPrice)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Guest info */}
      <div className="glass-card p-6 mb-6 animate-slide-in" style={{ animationDelay: '200ms' }}>
        <h2 className="font-heading text-body font-semibold text-text-primary mb-4">Guest Information</h2>
        <div className="space-y-2 text-body-sm">
          <div className="flex justify-between">
            <span className="text-text-secondary">Name</span>
            <span className="text-text-primary">{booking.guestName}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-text-secondary">Email</span>
            <span className="text-text-primary">{booking.guestEmail}</span>
          </div>
          {booking.guestPhone && (
            <div className="flex justify-between">
              <span className="text-text-secondary">Phone</span>
              <span className="text-text-primary">{booking.guestPhone}</span>
            </div>
          )}
          {booking.guestCompany && (
            <div className="flex justify-between">
              <span className="text-text-secondary">Company</span>
              <span className="text-text-primary">{booking.guestCompany}</span>
            </div>
          )}
        </div>
      </div>

      {/* CTA buttons */}
      <div className="flex flex-col sm:flex-row gap-3 animate-slide-in" style={{ animationDelay: '300ms' }}>
        <Link href="/my-bookings" className="btn-secondary flex-1 text-center">
          View My Bookings
        </Link>
        <Link href="/" className="btn-primary flex-1 text-center">
          Book Another Space
        </Link>
      </div>
    </div>
  );
}
