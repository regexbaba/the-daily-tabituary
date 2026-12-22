// Constants and small helpers used by the worker, the popup and the newspaper.

export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

export const DEFAULT_DAYS = 3;
export const MIN_DAYS = 1;
export const MAX_DAYS = 365;

export function clampDays(value) {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n) || n === 0) return DEFAULT_DAYS;
  return Math.min(MAX_DAYS, Math.max(MIN_DAYS, n));
}

export const plural = (n, word) => `${n.toLocaleString('en-US')} ${word}${n === 1 ? '' : 's'}`;

export const dayKey = (time) => new Date(time).toDateString();

export const deathsToday = (obits, now = Date.now()) =>
  obits.filter((o) => dayKey(o.closedAt) === dayKey(now)).length;

// "3 days and 4 hours", "2 hours", "less than a minute"
export function duration(ms) {
  if (ms < MINUTE) return 'less than a minute';
  const days = Math.floor(ms / DAY);
  const hours = Math.floor((ms % DAY) / HOUR);
  if (days >= 14 || (days && !hours)) return plural(days, 'day');
  if (days) return `${plural(days, 'day')} and ${plural(hours, 'hour')}`;
  if (hours) return plural(hours, 'hour');
  return plural(Math.floor(ms / MINUTE), 'minute');
}
