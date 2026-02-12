'use client';

import { useState, useEffect, useMemo } from 'react';
import { cn, formatTime, getTodayDate, getDateOffset } from '../lib/utils';

const HOURS = Array.from({ length: 17 }, (_, i) => i + 6); // 6-22

function parseTimeToHours(isoString) {
  const d = new Date(isoString);
  return d.getUTCHours() + d.getUTCMinutes() / 60;
}

function getCurrentTimeHours() {
  const now = new Date();
  return now.getUTCHours() + now.getUTCMinutes() / 60;
}

export default function TimelineView({
  availability,
  weekData,
  selectedDate,
  onDateChange,
  onSlotClick,
  view = 'day',
  onViewChange,
}) {
  const [currentTime, setCurrentTime] = useState(getCurrentTimeHours());

  useEffect(() => {
    const interval = setInterval(() => setCurrentTime(getCurrentTimeHours()), 60000);
    return () => clearInterval(interval);
  }, []);

  const today = getTodayDate();
  const isToday = selectedDate === today;
  const minDate = today;
  const maxDate = getDateOffset(14);

  const prevDay = () => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() - 1);
    const newDate = d.toISOString().split('T')[0];
    if (newDate >= minDate) onDateChange(newDate);
  };

  const nextDay = () => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() + 1);
    const newDate = d.toISOString().split('T')[0];
    if (newDate <= maxDate) onDateChange(newDate);
  };

  // Calculate booked blocks as percentage positions
  const bookedBlocks = useMemo(() => {
    if (!availability?.bookings) return [];
    return availability.bookings.map((b) => {
      const start = Math.max(parseTimeToHours(b.startTime), 6);
      const end = Math.min(parseTimeToHours(b.endTime), 22);
      return {
        left: ((start - 6) / 16) * 100,
        width: ((end - start) / 16) * 100,
        status: b.status,
      };
    });
  }, [availability]);

  const currentTimePosition = isToday
    ? ((Math.min(Math.max(currentTime, 6), 22) - 6) / 16) * 100
    : null;

  const handleTimelineClick = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const pct = x / rect.width;
    const clickedHour = 6 + pct * 16;

    // Check if clicked on a booked block
    const isBooked = bookedBlocks.some((block) => {
      const blockStart = 6 + (block.left / 100) * 16;
      const blockEnd = blockStart + (block.width / 100) * 16;
      return clickedHour >= blockStart && clickedHour < blockEnd;
    });

    if (!isBooked) {
      // Round to nearest 30 minutes
      const roundedHour = Math.floor(clickedHour);
      const minutes = clickedHour - roundedHour >= 0.5 ? '30' : '00';
      const startTime = `${String(roundedHour).padStart(2, '0')}:${minutes}`;
      onSlotClick?.(selectedDate, startTime);
    }
  };

  if (view === 'week') {
    return (
      <div className="space-y-4">
        {/* View toggle + date nav */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button onClick={prevDay} className="btn-ghost p-1.5" aria-label="Previous week">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M10 4l-4 4 4 4" />
              </svg>
            </button>
            <input
              type="date"
              value={selectedDate}
              min={minDate}
              max={maxDate}
              onChange={(e) => onDateChange(e.target.value)}
              className="input-field w-auto text-body-sm"
            />
            <button onClick={nextDay} className="btn-ghost p-1.5" aria-label="Next week">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M6 4l4 4-4 4" />
              </svg>
            </button>
          </div>
          <div className="flex gap-1">
            <button onClick={() => onViewChange('day')} className={cn('btn-ghost text-caption', view === 'day' && 'text-neon-cyan')}>Day</button>
            <button onClick={() => onViewChange('week')} className={cn('btn-ghost text-caption', view === 'week' && 'text-neon-cyan')}>Week</button>
          </div>
        </div>

        {/* Week grid */}
        <div className="grid grid-cols-7 gap-2">
          {(weekData?.days || []).map((day) => {
            const d = new Date(day.date + 'T00:00:00');
            const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
            const dayNum = d.getDate();
            const availPct = day.availableHours ? Math.round((day.availableHours / 16) * 100) : 100;

            return (
              <button
                key={day.date}
                onClick={() => {
                  onDateChange(day.date);
                  onViewChange('day');
                }}
                className="glass-card p-3 hover:border-border-glow transition-all duration-200 text-center"
              >
                <p className="text-caption text-text-secondary">{dayName}</p>
                <p className="font-heading text-subheading text-text-primary">{dayNum}</p>
                <div className="mt-2 h-2 bg-bg-tertiary rounded-full overflow-hidden">
                  <div
                    className="h-full bg-neon-green/60 rounded-full transition-all duration-300"
                    style={{ width: `${availPct}%` }}
                  />
                </div>
                <p className="text-caption text-text-tertiary mt-1">{day.bookingCount} bookings</p>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // Day view
  return (
    <div className="space-y-4">
      {/* View toggle + date nav */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button onClick={prevDay} className="btn-ghost p-1.5" aria-label="Previous day">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M10 4l-4 4 4 4" />
            </svg>
          </button>
          <input
            type="date"
            value={selectedDate}
            min={minDate}
            max={maxDate}
            onChange={(e) => onDateChange(e.target.value)}
            className="input-field w-auto text-body-sm"
          />
          <button onClick={nextDay} className="btn-ghost p-1.5" aria-label="Next day">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M6 4l4 4-4 4" />
            </svg>
          </button>
        </div>
        <div className="flex gap-1">
          <button onClick={() => onViewChange('day')} className={cn('btn-ghost text-caption', view === 'day' && 'text-neon-cyan')}>Day</button>
          <button onClick={() => onViewChange('week')} className={cn('btn-ghost text-caption', view === 'week' && 'text-neon-cyan')}>Week</button>
        </div>
      </div>

      {/* Timeline */}
      <div className="glass-card p-4">
        {/* Hour labels */}
        <div className="flex mb-2">
          {HOURS.map((h) => (
            <div key={h} className="flex-1 text-center text-caption text-text-tertiary">
              {h}:00
            </div>
          ))}
        </div>

        {/* Timeline bar */}
        <div
          className="relative h-14 bg-bg-tertiary rounded-lg overflow-hidden cursor-pointer"
          onClick={handleTimelineClick}
        >
          {/* Grid lines */}
          {HOURS.map((h, i) => (
            <div
              key={h}
              className="absolute top-0 bottom-0 w-px bg-border-default"
              style={{ left: `${(i / 16) * 100}%` }}
            />
          ))}

          {/* Available background (green tint) */}
          <div className="absolute inset-0 bg-neon-green/5" />

          {/* Booked blocks */}
          {bookedBlocks.map((block, i) => (
            <div
              key={i}
              className={cn(
                'absolute top-1 bottom-1 rounded flex items-center justify-center text-caption font-medium pointer-events-none',
                block.status === 'in_progress' || block.status === 'checked_in'
                  ? 'bg-neon-red/30 border border-neon-red/50 text-neon-red'
                  : 'bg-neon-amber/30 border border-neon-amber/50 text-neon-amber'
              )}
              style={{ left: `${block.left}%`, width: `${block.width}%` }}
            >
              Booked
            </div>
          ))}

          {/* Current time marker */}
          {currentTimePosition !== null && currentTimePosition >= 0 && currentTimePosition <= 100 && (
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-neon-red z-10"
              style={{ left: `${currentTimePosition}%` }}
            >
              <div className="absolute -top-5 left-1/2 -translate-x-1/2 bg-neon-red text-white text-[10px] px-1 rounded font-mono whitespace-nowrap">
                {formatTime(new Date())}
              </div>
            </div>
          )}
        </div>

        {/* Legend */}
        <div className="flex items-center gap-4 mt-3 text-caption text-text-tertiary">
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded bg-neon-green/20 border border-neon-green/40" />
            <span>Available (click to book)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded bg-neon-red/30 border border-neon-red/50" />
            <span>Booked</span>
          </div>
          {isToday && (
            <div className="flex items-center gap-1.5">
              <div className="w-0.5 h-3 bg-neon-red" />
              <span>Current time</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
