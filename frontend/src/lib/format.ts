/** Stored scheduling times are UTC without a suffix (\"2027-02-06 20:00:00\"). */
export function toDate(value?: string | null): Date | null {
  if (!value) return null;
  const text = String(value).trim();
  const iso = /T|Z/.test(text) ? text : `${text.slice(0, 19).replace(' ', 'T')}Z`;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** @deprecated Stored times are UTC; this is now an alias kept for compatibility. */
export function toBdDate(value?: string | null): Date | null {
  return toDate(value);
}

export const formatDate = (value?: string | null) =>
  toDate(value)?.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Dhaka' }) || '';

export const formatDateTime = (value?: string | null, _options?: { bd?: boolean }) => {
  const date = toDate(value);
  if (!date) return '';
  return date
    .toLocaleString('en-GB', {
      day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true,
      timeZone: 'Asia/Dhaka',
    })
    .replace(/\b(am|pm)\b/i, (part) => part.toUpperCase());
};

/** \"20:00\" -> \"8:00 PM\". Keeps the stored 24-hour value untouched. */
export const formatClock = (value?: string | null) => {
  const match = String(value || '').match(/^(\d{1,2}):(\d{2})/);
  if (!match) return String(value || '');
  const hours = Number(match[1]);
  const minutes = match[2];
  const suffix = hours >= 12 ? 'PM' : 'AM';
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${hour12}:${minutes} ${suffix}`;
};

export function countdownParts(value?: string | null) {
  const date = toDate(value);
  if (!date) return { days: 0, hours: 0, minutes: 0, seconds: 0, started: false };
  const diff = date.getTime() - Date.now();
  if (diff <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0, started: true };
  return {
    days: Math.floor(diff / 86_400_000),
    hours: Math.floor((diff % 86_400_000) / 3_600_000),
    minutes: Math.floor((diff % 3_600_000) / 60_000),
    seconds: Math.floor((diff % 60_000) / 1000),
    started: false,
  };
}

export function countdown(value?: string | null) {
  const date = toDate(value);
  if (!date) return '';
  const diff = date.getTime() - Date.now();
  if (diff <= 0) return 'Started';
  const days = Math.floor(diff / 86_400_000);
  const hours = Math.floor((diff % 86_400_000) / 3_600_000);
  const minutes = Math.floor((diff % 3_600_000) / 60_000);
  const seconds = Math.floor((diff % 60_000) / 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  if (days > 0) return `${days}d ${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s left`;
  if (hours > 0) return `${hours}h ${pad(minutes)}m ${pad(seconds)}s left`;
  return `${minutes}m ${pad(seconds)}s left`;
}

export const en = <T,>(value: T): T => value;