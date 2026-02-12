import clsx from 'clsx';

/** Merge class names, filtering out falsy values. */
export function cn(...inputs) {
  return clsx(...inputs);
}

/** Format a number as USD currency. */
export function formatCurrency(amount) {
  const num = typeof amount === 'string' ? parseFloat(amount) : amount;
  if (isNaN(num)) return '$0.00';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(num);
}

/** Format a date string or Date object to a readable date. */
export function formatDate(dateInput) {
  if (!dateInput) return '';
  const d = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  return d.toLocaleDateString('en-US', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

/** Format a time string or ISO date to a readable time (e.g., "2:00 PM"). */
export function formatTime(timeInput) {
  if (!timeInput) return '';
  const d = typeof timeInput === 'string' ? new Date(timeInput) : timeInput;
  if (isNaN(d.getTime())) {
    // Might be HH:MM format
    const parts = String(timeInput).split(':');
    if (parts.length >= 2) {
      const h = parseInt(parts[0], 10);
      const m = parseInt(parts[1], 10);
      const ampm = h >= 12 ? 'PM' : 'AM';
      const displayH = h === 0 ? 12 : h > 12 ? h - 12 : h;
      return `${displayH}:${String(m).padStart(2, '0')} ${ampm}`;
    }
    return timeInput;
  }
  return d.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

/** Format a duration in hours (e.g., 2.5 => "2h 30m"). */
export function formatDuration(hours) {
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  if (m === 0) return `${h}h`;
  if (h === 0) return `${m}m`;
  return `${h}h ${m}m`;
}

/** Get Tailwind color classes for a booking status. */
export function getStatusColor(status) {
  const colors = {
    confirmed: {
      bg: 'bg-neon-cyan/20',
      text: 'text-neon-cyan',
      border: 'border-neon-cyan',
      dot: 'bg-neon-cyan',
    },
    checked_in: {
      bg: 'bg-neon-green/20',
      text: 'text-neon-green',
      border: 'border-neon-green',
      dot: 'bg-neon-green',
    },
    in_progress: {
      bg: 'bg-neon-amber/20',
      text: 'text-neon-amber',
      border: 'border-neon-amber',
      dot: 'bg-neon-amber',
    },
    completed: {
      bg: 'bg-muted-green/20',
      text: 'text-muted-green',
      border: 'border-muted-green',
      dot: 'bg-muted-green',
    },
    cancelled: {
      bg: 'bg-neon-red/20',
      text: 'text-neon-red',
      border: 'border-neon-red',
      dot: 'bg-neon-red',
    },
    no_show: {
      bg: 'bg-grey-muted/20',
      text: 'text-grey-muted',
      border: 'border-grey-muted',
      dot: 'bg-grey-muted',
    },
  };
  return colors[status] || colors.confirmed;
}

/** Get human-readable label for a booking status. */
export function getStatusLabel(status) {
  const labels = {
    confirmed: 'Confirmed',
    checked_in: 'Checked In',
    in_progress: 'In Progress',
    completed: 'Completed',
    cancelled: 'Cancelled',
    no_show: 'No Show',
  };
  return labels[status] || status;
}

/** Get the availability status color for the floor map. */
export function getAvailabilityColor(status) {
  switch (status) {
    case 'available':
      return { fill: '#39ff1433', stroke: '#39ff14', glow: 'glow-green' };
    case 'upcoming':
      return { fill: '#ff9f1c33', stroke: '#ff9f1c', glow: 'glow-amber' };
    case 'occupied':
      return { fill: '#ff336633', stroke: '#ff3366', glow: '' };
    case 'maintenance':
      return { fill: '#2a2a3a', stroke: '#6b7280', glow: '' };
    default:
      return { fill: '#39ff1433', stroke: '#39ff14', glow: 'glow-green' };
  }
}

/** Get an amenity icon emoji/symbol (simple approach without external icon lib). */
export function getAmenityIcon(iconName) {
  const icons = {
    monitor: '\u{1F5A5}',
    'standing-desk': '\u{1F9CD}',
    whiteboard: '\u{1F4CB}',
    video: '\u{1F4F9}',
    phone: '\u{260E}',
    printer: '\u{1F5A8}',
    sun: '\u{2600}',
    power: '\u{26A1}',
    lock: '\u{1F512}',
    coffee: '\u{2615}',
  };
  return icons[iconName] || '\u{2022}';
}

/** Get a space type icon. */
export function getSpaceTypeIcon(typeName) {
  const icons = {
    'Hot Desk': '\u{1F4BB}',
    'Dedicated Desk': '\u{1F5A5}',
    'Phone Booth': '\u{260E}',
    'Meeting Room': '\u{1F465}',
    'Private Office': '\u{1F3E2}',
    'Event Space': '\u{1F389}',
  };
  return icons[typeName] || '\u{1F4BC}';
}

/** Generate time slots in 30-minute increments from startHour to endHour. */
export function generateTimeSlots(startHour = 6, endHour = 22) {
  const slots = [];
  for (let h = startHour; h < endHour; h++) {
    slots.push(`${String(h).padStart(2, '0')}:00`);
    slots.push(`${String(h).padStart(2, '0')}:30`);
  }
  slots.push(`${String(endHour).padStart(2, '0')}:00`);
  return slots;
}

/** Get today's date as YYYY-MM-DD in local timezone. */
export function getTodayDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Get a date N days from today as YYYY-MM-DD. */
export function getDateOffset(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Check if a time string (HH:MM) has passed today. */
export function isTimePastToday(time, date) {
  const today = getTodayDate();
  if (date !== today) return false;
  const now = new Date();
  const [h, m] = time.split(':').map(Number);
  const target = new Date();
  target.setHours(h, m, 0, 0);
  return now >= target;
}
