'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import {
  fetchSpace,
  fetchSpaceAvailability,
  createBooking,
  validatePromoCode,
  ensureSession,
} from '../../../lib/api';
import {
  cn,
  formatCurrency,
  formatDate,
  formatTime,
  formatDuration,
  generateTimeSlots,
  getTodayDate,
  getDateOffset,
  isTimePastToday,
  getAmenityIcon,
} from '../../../lib/utils';
import BookingWizard from '../../../components/BookingWizard';
import TimelineView from '../../../components/TimelineView';
import { SkeletonCard } from '../../../components/LoadingSkeleton';

const ADD_ONS = [
  { id: 1, name: 'Catering package -- coffee & snacks', price: 15, applicableTypes: null },
  { id: 2, name: 'AV equipment setup', price: 25, applicableTypes: ['Meeting Room', 'Event Space'] },
  { id: 3, name: 'Extra monitor', price: 10, applicableTypes: ['Hot Desk', 'Dedicated Desk'] },
  { id: 4, name: 'Parking pass', price: 8, applicableTypes: null },
];

const REFERRAL_OPTIONS = [
  'Word of mouth',
  'Social media',
  'Google',
  'Referral',
  'Other',
];

export default function BookingPage() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const spaceId = params.spaceId;

  // Space data
  const [space, setSpace] = useState(null);
  const [availability, setAvailability] = useState(null);
  const [weekData, setWeekData] = useState(null);
  const [loadingSpace, setLoadingSpace] = useState(true);
  const [spaceError, setSpaceError] = useState(null);

  // Timeline view state
  const [timelineView, setTimelineView] = useState('day');
  const [timelineDate, setTimelineDate] = useState(
    searchParams.get('date') || getTodayDate()
  );

  // Wizard state
  const [step, setStep] = useState(1);

  // Step 1: Configure
  const [bookingDate, setBookingDate] = useState(
    searchParams.get('date') || getTodayDate()
  );
  const [startTime, setStartTime] = useState(searchParams.get('start') || '09:00');
  const [endTime, setEndTime] = useState(searchParams.get('end') || '10:00');
  const [selectedAddons, setSelectedAddons] = useState([]);
  const [specialRequests, setSpecialRequests] = useState('');

  // Step 2: Guest details
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [guestCompany, setGuestCompany] = useState('');
  const [referralSource, setReferralSource] = useState('');

  // Step 3: Review
  const [promoCode, setPromoCode] = useState('');
  const [promoResult, setPromoResult] = useState(null);
  const [promoLoading, setPromoLoading] = useState(false);
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');

  // General
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [validationErrors, setValidationErrors] = useState({});

  // Load space data
  useEffect(() => {
    async function load() {
      try {
        setLoadingSpace(true);
        setSpaceError(null);
        const res = await fetchSpace(spaceId);
        setSpace(res?.data);
      } catch (err) {
        setSpaceError(err.message);
      } finally {
        setLoadingSpace(false);
      }
    }
    load();
  }, [spaceId]);

  // Load availability when date changes
  const loadAvailability = useCallback(async () => {
    if (!spaceId) return;
    try {
      if (timelineView === 'week') {
        const res = await fetchSpaceAvailability(spaceId, timelineDate, true);
        setWeekData(res?.data);
      } else {
        const res = await fetchSpaceAvailability(spaceId, timelineDate);
        setAvailability(res?.data);
      }
    } catch {
      // Availability load failed silently
    }
  }, [spaceId, timelineDate, timelineView]);

  useEffect(() => {
    loadAvailability();
  }, [loadAvailability]);

  // Time slots
  const timeSlots = useMemo(() => generateTimeSlots(6, 22), []);

  // Filter valid end times (must be after start, max 8h gap, within operating hours)
  const validEndTimes = useMemo(() => {
    if (!startTime) return [];
    const [sh, sm] = startTime.split(':').map(Number);
    const startMinutes = sh * 60 + sm;
    return timeSlots.filter((t) => {
      const [eh, em] = t.split(':').map(Number);
      const endMinutes = eh * 60 + em;
      const durationHrs = (endMinutes - startMinutes) / 60;
      return durationHrs >= 1 && durationHrs <= 8;
    });
  }, [startTime, timeSlots]);

  // Filter valid start times (must be in future if today)
  const validStartTimes = useMemo(() => {
    return timeSlots.filter((t) => {
      if (t === '22:00') return false; // Can't start at closing
      if (bookingDate === getTodayDate()) {
        return !isTimePastToday(t, bookingDate);
      }
      return true;
    });
  }, [timeSlots, bookingDate]);

  // Calculate duration
  const durationHours = useMemo(() => {
    if (!startTime || !endTime) return 0;
    const [sh, sm] = startTime.split(':').map(Number);
    const [eh, em] = endTime.split(':').map(Number);
    return (eh * 60 + em - (sh * 60 + sm)) / 60;
  }, [startTime, endTime]);

  // Applicable add-ons for this space type
  const applicableAddons = useMemo(() => {
    if (!space) return [];
    const typeName = space.spaceType?.name;
    return ADD_ONS.filter(
      (addon) => addon.applicableTypes === null || addon.applicableTypes.includes(typeName)
    );
  }, [space]);

  // Price calculation
  const basePrice = useMemo(() => {
    if (!space || durationHours <= 0) return 0;
    return durationHours * parseFloat(space.hourlyRate);
  }, [space, durationHours]);

  const addonTotal = useMemo(() => {
    return selectedAddons.reduce((sum, addonId) => {
      const addon = ADD_ONS.find((a) => a.id === addonId);
      return sum + (addon?.price || 0);
    }, 0);
  }, [selectedAddons]);

  const discountAmount = promoResult?.valid ? parseFloat(promoResult.discountAmount) : 0;
  const totalPrice = Math.max(0, basePrice + addonTotal - discountAmount);

  // Pre-fill from timeline slot click
  const handleSlotClick = useCallback(
    (date, time) => {
      setBookingDate(date);
      setStartTime(time);
      // Auto-set end time to +1 hour
      const [h, m] = time.split(':').map(Number);
      const endH = Math.min(h + 1, 22);
      setEndTime(`${String(endH).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
    },
    []
  );

  // Validate step 1
  const validateStep1 = () => {
    const errors = {};
    if (!bookingDate) errors.bookingDate = 'Date is required';
    if (!startTime) errors.startTime = 'Start time is required';
    if (!endTime) errors.endTime = 'End time is required';
    if (durationHours < 1) errors.endTime = 'Minimum booking is 1 hour';
    if (durationHours > 8) errors.endTime = 'Maximum booking is 8 hours';
    if (bookingDate === getTodayDate() && isTimePastToday(startTime, bookingDate)) {
      errors.startTime = 'Start time must be in the future';
    }
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Validate step 2
  const validateStep2 = () => {
    const errors = {};
    if (!guestName || guestName.trim().length < 2)
      errors.guestName = 'Name must be at least 2 characters';
    if (!guestEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guestEmail))
      errors.guestEmail = 'Valid email address is required';
    if (guestPhone && (guestPhone.replace(/\D/g, '').length < 7 || guestPhone.replace(/\D/g, '').length > 15))
      errors.guestPhone = 'Phone must be 7-15 digits';
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Validate step 3
  const validateStep3 = () => {
    const errors = {};
    if (!cardNumber.trim()) errors.cardNumber = 'Card number is required';
    if (!cardExpiry.trim()) errors.cardExpiry = 'Expiry date is required';
    if (!cardCvv.trim()) errors.cardCvv = 'CVV is required';
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Apply promo code
  const handleApplyPromo = async () => {
    if (!promoCode.trim()) return;
    setPromoLoading(true);
    try {
      const res = await validatePromoCode(
        promoCode.toUpperCase(),
        space?.spaceType?.name,
        basePrice
      );
      setPromoResult(res?.data);
    } catch (err) {
      setPromoResult({ valid: false, message: err.message });
    } finally {
      setPromoLoading(false);
    }
  };

  // Submit booking
  const handleSubmit = async () => {
    if (!validateStep3()) return;
    setSubmitting(true);
    setSubmitError(null);

    try {
      await ensureSession();

      const bookingData = {
        spaceId: parseInt(spaceId),
        date: bookingDate,
        startTime,
        endTime,
        guestName: guestName.trim(),
        guestEmail: guestEmail.trim(),
        guestPhone: guestPhone.trim() || undefined,
        guestCompany: guestCompany.trim() || undefined,
        referralSource: referralSource || undefined,
        specialRequests: specialRequests.trim() || undefined,
        addons: selectedAddons,
        promoCode: promoResult?.valid ? promoCode.toUpperCase() : undefined,
      };

      const res = await createBooking(bookingData);
      const bookingId = res?.data?.id;
      if (bookingId) {
        router.push(`/booking/${bookingId}`);
      }
    } catch (err) {
      if (err.code === 'TIME_CONFLICT') {
        setSubmitError(
          'This time slot is no longer available. Please go back and choose another time.'
        );
      } else {
        setSubmitError(err.message || 'Failed to create booking. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const goNext = () => {
    if (step === 1 && validateStep1()) setStep(2);
    else if (step === 2 && validateStep2()) setStep(3);
  };

  const goBack = () => {
    setValidationErrors({});
    setStep(Math.max(1, step - 1));
  };

  if (loadingSpace) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <SkeletonCard />
      </div>
    );
  }

  if (spaceError || !space) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8 text-center">
        <div className="glass-card p-8">
          <h2 className="font-heading text-heading text-neon-red mb-2">Space Not Found</h2>
          <p className="text-text-secondary mb-4">{spaceError || 'This space could not be loaded.'}</p>
          <button onClick={() => router.push('/')} className="btn-primary">
            Browse Spaces
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Space header */}
      <div className="glass-card p-6 mb-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded-pill text-caption font-medium bg-neon-cyan/15 text-neon-cyan border border-neon-cyan/30">
                {space.spaceType?.name}
              </span>
              <span className="px-2.5 py-0.5 rounded-pill text-caption font-medium bg-bg-tertiary text-text-secondary border border-border-default">
                {space.floor?.name}
              </span>
            </div>
            <h1 className="font-heading text-heading text-text-primary">{space.name}</h1>
            <p className="text-text-secondary text-body-sm mt-1">
              Capacity: {space.capacity} {space.capacity === 1 ? 'person' : 'people'}
            </p>
          </div>
          <div className="text-right">
            <p className="font-mono text-heading text-neon-cyan">
              {formatCurrency(space.hourlyRate)}
              <span className="text-body-sm text-text-tertiary font-body">/hr</span>
            </p>
          </div>
        </div>
        {space.amenities && space.amenities.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-3">
            {space.amenities.map((a) => (
              <span key={a.id} className="px-2 py-0.5 rounded-pill text-caption bg-bg-tertiary text-text-secondary border border-border-default">
                {getAmenityIcon(a.icon)} {a.name}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Availability timeline */}
      <div className="mb-8">
        <h2 className="font-heading text-subheading text-text-primary mb-4">Availability</h2>
        <TimelineView
          availability={availability}
          weekData={weekData}
          selectedDate={timelineDate}
          onDateChange={setTimelineDate}
          onSlotClick={handleSlotClick}
          view={timelineView}
          onViewChange={setTimelineView}
        />
      </div>

      {/* Booking wizard */}
      <BookingWizard currentStep={step}>
        {/* STEP 1: Configure */}
        {step === 1 && (
          <div className="glass-card p-6 space-y-5">
            <h2 className="font-heading text-subheading text-text-primary">Configure Your Booking</h2>

            {/* Date */}
            <div>
              <label className="block text-body-sm text-text-secondary mb-1.5">Date</label>
              <input
                type="date"
                value={bookingDate}
                min={getTodayDate()}
                max={getDateOffset(14)}
                onChange={(e) => setBookingDate(e.target.value)}
                className={cn('input-field', validationErrors.bookingDate && 'border-neon-red')}
              />
              {validationErrors.bookingDate && (
                <p className="text-neon-red text-caption mt-1">{validationErrors.bookingDate}</p>
              )}
            </div>

            {/* Start & End Time */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-body-sm text-text-secondary mb-1.5">Start Time</label>
                <select
                  value={startTime}
                  onChange={(e) => {
                    setStartTime(e.target.value);
                    // Auto-adjust end time
                    const [h, m] = e.target.value.split(':').map(Number);
                    const newEnd = `${String(Math.min(h + 1, 22)).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
                    setEndTime(newEnd);
                  }}
                  className={cn('select-field', validationErrors.startTime && 'border-neon-red')}
                >
                  {validStartTimes.map((t) => (
                    <option key={t} value={t}>{formatTime(t)}</option>
                  ))}
                </select>
                {validationErrors.startTime && (
                  <p className="text-neon-red text-caption mt-1">{validationErrors.startTime}</p>
                )}
              </div>
              <div>
                <label className="block text-body-sm text-text-secondary mb-1.5">End Time</label>
                <select
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className={cn('select-field', validationErrors.endTime && 'border-neon-red')}
                >
                  {validEndTimes.map((t) => (
                    <option key={t} value={t}>{formatTime(t)}</option>
                  ))}
                </select>
                {validationErrors.endTime && (
                  <p className="text-neon-red text-caption mt-1">{validationErrors.endTime}</p>
                )}
              </div>
            </div>

            {/* Duration & price display */}
            {durationHours > 0 && (
              <div className="bg-bg-tertiary rounded-card p-4 border border-border-default">
                <div className="flex justify-between text-body-sm">
                  <span className="text-text-secondary">Duration</span>
                  <span className="text-text-primary font-medium">{formatDuration(durationHours)}</span>
                </div>
                <div className="flex justify-between text-body-sm mt-1">
                  <span className="text-text-secondary">Base price ({formatCurrency(space.hourlyRate)} x {durationHours}h)</span>
                  <span className="font-mono text-neon-cyan">{formatCurrency(basePrice)}</span>
                </div>
                {addonTotal > 0 && (
                  <div className="flex justify-between text-body-sm mt-1">
                    <span className="text-text-secondary">Add-ons</span>
                    <span className="font-mono text-neon-amber">+{formatCurrency(addonTotal)}</span>
                  </div>
                )}
                <div className="border-t border-border-default mt-2 pt-2 flex justify-between">
                  <span className="text-text-primary font-semibold">Total</span>
                  <span className="font-mono text-heading text-neon-cyan">{formatCurrency(basePrice + addonTotal)}</span>
                </div>
              </div>
            )}

            {/* Add-ons */}
            <div>
              <label className="block text-body-sm text-text-secondary mb-2">Add-ons</label>
              <div className="space-y-2">
                {applicableAddons.map((addon) => (
                  <label
                    key={addon.id}
                    className="flex items-center gap-3 p-3 rounded-card bg-bg-secondary border border-border-default hover:border-border-glow transition-all cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={selectedAddons.includes(addon.id)}
                      onChange={() => {
                        setSelectedAddons((prev) =>
                          prev.includes(addon.id)
                            ? prev.filter((id) => id !== addon.id)
                            : [...prev, addon.id]
                        );
                      }}
                      className="rounded border-border-default bg-bg-primary text-neon-cyan focus:ring-neon-cyan/50 w-4 h-4"
                    />
                    <span className="flex-1 text-body-sm text-text-primary">{addon.name}</span>
                    <span className="font-mono text-body-sm text-neon-amber">+{formatCurrency(addon.price)}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Special requests */}
            <div>
              <label className="block text-body-sm text-text-secondary mb-1.5">
                Special Requests <span className="text-text-tertiary">(optional)</span>
              </label>
              <textarea
                value={specialRequests}
                onChange={(e) => setSpecialRequests(e.target.value.slice(0, 500))}
                placeholder="Any special requirements for your booking..."
                rows={3}
                className="input-field resize-none"
                maxLength={500}
              />
              <p className="text-text-tertiary text-caption mt-1">{specialRequests.length}/500</p>
            </div>

            <div className="flex justify-end pt-2">
              <button onClick={goNext} className="btn-primary px-8">
                Next
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: Guest Details */}
        {step === 2 && (
          <div className="glass-card p-6 space-y-5">
            <h2 className="font-heading text-subheading text-text-primary">Guest Details</h2>

            <div>
              <label className="block text-body-sm text-text-secondary mb-1.5">
                Name <span className="text-neon-red">*</span>
              </label>
              <input
                type="text"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="Your full name"
                className={cn('input-field', validationErrors.guestName && 'border-neon-red')}
              />
              {validationErrors.guestName && (
                <p className="text-neon-red text-caption mt-1">{validationErrors.guestName}</p>
              )}
            </div>

            <div>
              <label className="block text-body-sm text-text-secondary mb-1.5">
                Email <span className="text-neon-red">*</span>
              </label>
              <input
                type="email"
                value={guestEmail}
                onChange={(e) => setGuestEmail(e.target.value)}
                placeholder="your@email.com"
                className={cn('input-field', validationErrors.guestEmail && 'border-neon-red')}
              />
              {validationErrors.guestEmail && (
                <p className="text-neon-red text-caption mt-1">{validationErrors.guestEmail}</p>
              )}
            </div>

            <div>
              <label className="block text-body-sm text-text-secondary mb-1.5">
                Phone <span className="text-text-tertiary">(optional)</span>
              </label>
              <input
                type="tel"
                value={guestPhone}
                onChange={(e) => setGuestPhone(e.target.value)}
                placeholder="Your phone number"
                className={cn('input-field', validationErrors.guestPhone && 'border-neon-red')}
              />
              {validationErrors.guestPhone && (
                <p className="text-neon-red text-caption mt-1">{validationErrors.guestPhone}</p>
              )}
            </div>

            <div>
              <label className="block text-body-sm text-text-secondary mb-1.5">
                Company <span className="text-text-tertiary">(optional)</span>
              </label>
              <input
                type="text"
                value={guestCompany}
                onChange={(e) => setGuestCompany(e.target.value)}
                placeholder="Your company name"
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-body-sm text-text-secondary mb-1.5">
                How did you hear about us? <span className="text-text-tertiary">(optional)</span>
              </label>
              <select
                value={referralSource}
                onChange={(e) => setReferralSource(e.target.value)}
                className="select-field"
              >
                <option value="">Select...</option>
                {REFERRAL_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            </div>

            <div className="flex justify-between pt-2">
              <button onClick={goBack} className="btn-ghost">
                Back
              </button>
              <button onClick={goNext} className="btn-primary px-8">
                Next
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Review & Confirm */}
        {step === 3 && (
          <div className="glass-card p-6 space-y-6">
            <h2 className="font-heading text-subheading text-text-primary">Review & Confirm</h2>

            {/* Booking summary */}
            <div className="bg-bg-tertiary rounded-card p-5 space-y-3 border border-border-default">
              <h3 className="font-heading text-body font-semibold text-text-primary">Booking Summary</h3>

              <div className="grid grid-cols-2 gap-2 text-body-sm">
                <span className="text-text-secondary">Space</span>
                <span className="text-text-primary font-medium">{space.name}</span>

                <span className="text-text-secondary">Date</span>
                <span className="text-text-primary">{formatDate(bookingDate + 'T00:00:00')}</span>

                <span className="text-text-secondary">Time</span>
                <span className="text-text-primary">
                  {formatTime(startTime)} -- {formatTime(endTime)}
                </span>

                <span className="text-text-secondary">Duration</span>
                <span className="text-text-primary">{formatDuration(durationHours)}</span>

                <span className="text-text-secondary">Guest</span>
                <span className="text-text-primary">{guestName}</span>

                <span className="text-text-secondary">Email</span>
                <span className="text-text-primary">{guestEmail}</span>
              </div>

              <div className="border-t border-border-default pt-3 space-y-1.5">
                <div className="flex justify-between text-body-sm">
                  <span className="text-text-secondary">
                    Base ({formatCurrency(space.hourlyRate)} x {durationHours}h)
                  </span>
                  <span className="font-mono text-text-primary">{formatCurrency(basePrice)}</span>
                </div>

                {selectedAddons.map((addonId) => {
                  const addon = ADD_ONS.find((a) => a.id === addonId);
                  return addon ? (
                    <div key={addonId} className="flex justify-between text-body-sm">
                      <span className="text-text-secondary">{addon.name}</span>
                      <span className="font-mono text-neon-amber">+{formatCurrency(addon.price)}</span>
                    </div>
                  ) : null;
                })}

                {discountAmount > 0 && (
                  <div className="flex justify-between text-body-sm">
                    <span className="text-neon-green">Promo discount ({promoCode.toUpperCase()})</span>
                    <span className="font-mono text-neon-green">-{formatCurrency(discountAmount)}</span>
                  </div>
                )}

                <div className="border-t border-border-default pt-2 flex justify-between">
                  <span className="text-text-primary font-semibold text-body">Total</span>
                  <span className="font-mono text-heading text-neon-cyan">{formatCurrency(totalPrice)}</span>
                </div>
              </div>
            </div>

            {/* Promo code */}
            <div>
              <label className="block text-body-sm text-text-secondary mb-1.5">Promo Code</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={promoCode}
                  onChange={(e) => {
                    setPromoCode(e.target.value);
                    setPromoResult(null);
                  }}
                  placeholder="Enter promo code"
                  className="input-field flex-1 font-mono uppercase"
                  disabled={promoResult?.valid}
                />
                <button
                  onClick={handleApplyPromo}
                  disabled={promoLoading || !promoCode.trim() || promoResult?.valid}
                  className="btn-secondary whitespace-nowrap"
                >
                  {promoLoading ? 'Checking...' : promoResult?.valid ? 'Applied' : 'Apply'}
                </button>
              </div>
              {promoResult && (
                <p
                  className={cn(
                    'text-caption mt-1.5 font-medium',
                    promoResult.valid ? 'text-neon-green' : 'text-neon-red'
                  )}
                >
                  {promoResult.message}
                </p>
              )}
            </div>

            {/* Payment form (simulated) */}
            <div>
              <h3 className="font-heading text-body font-semibold text-text-primary mb-3">Payment Details</h3>
              <p className="text-text-tertiary text-caption mb-3">(Demo: any input accepted)</p>
              <div className="space-y-3">
                <div>
                  <label className="block text-body-sm text-text-secondary mb-1.5">Card Number</label>
                  <input
                    type="text"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    placeholder="4242 4242 4242 4242"
                    className={cn('input-field font-mono', validationErrors.cardNumber && 'border-neon-red')}
                  />
                  {validationErrors.cardNumber && (
                    <p className="text-neon-red text-caption mt-1">{validationErrors.cardNumber}</p>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-body-sm text-text-secondary mb-1.5">Expiry</label>
                    <input
                      type="text"
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(e.target.value)}
                      placeholder="MM/YY"
                      className={cn('input-field font-mono', validationErrors.cardExpiry && 'border-neon-red')}
                    />
                    {validationErrors.cardExpiry && (
                      <p className="text-neon-red text-caption mt-1">{validationErrors.cardExpiry}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-body-sm text-text-secondary mb-1.5">CVV</label>
                    <input
                      type="text"
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value)}
                      placeholder="123"
                      className={cn('input-field font-mono', validationErrors.cardCvv && 'border-neon-red')}
                      maxLength={4}
                    />
                    {validationErrors.cardCvv && (
                      <p className="text-neon-red text-caption mt-1">{validationErrors.cardCvv}</p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Submit error */}
            {submitError && (
              <div className="bg-neon-red/10 border border-neon-red/30 rounded-card p-3 text-neon-red text-body-sm">
                {submitError}
              </div>
            )}

            {/* Actions */}
            <div className="flex justify-between pt-2">
              <button onClick={goBack} className="btn-ghost">
                Back
              </button>
              <button
                onClick={handleSubmit}
                disabled={submitting}
                className="btn-primary px-8"
              >
                {submitting ? (
                  <span className="flex items-center gap-2">
                    <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" opacity="0.3" />
                      <path d="M4 12a8 8 0 018-8" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
                    </svg>
                    Confirming...
                  </span>
                ) : (
                  'Confirm Booking'
                )}
              </button>
            </div>
          </div>
        )}
      </BookingWizard>
    </div>
  );
}
