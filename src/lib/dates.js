// A "day" is the user's local calendar date as YYYY-MM-DD, so totals never shift with the server's time zone.
export const DAY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const pad = (n) => String(n).padStart(2, '0');
export const toDay = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const utc = (day) => new Date(`${day}T00:00:00Z`);
export const addDays = (day, n) => new Date(utc(day).getTime() + n * 86_400_000).toISOString().slice(0, 10);
export const weekStart = (day) => addDays(day, -((utc(day).getUTCDay() + 6) % 7));
export const daysFrom = (start, n) => Array.from({ length: n }, (_, i) => addDays(start, i));
export const isDay = (s) => DAY.test(s) && !Number.isNaN(utc(s).getTime()) && utc(s).toISOString().startsWith(s);
export const formatDay = (day, opts = { weekday: 'long', day: 'numeric', month: 'long' }) => new Intl.DateTimeFormat('en-GB', { ...opts, timeZone: 'UTC' }).format(utc(day));
export function ageOn(dateOfBirth, now = new Date()) {
  if (!dateOfBirth) return null;
  const b = new Date(dateOfBirth);
  const before = now.getUTCMonth() < b.getUTCMonth() || (now.getUTCMonth() === b.getUTCMonth() && now.getUTCDate() < b.getUTCDate());
  return now.getUTCFullYear() - b.getUTCFullYear() - (before ? 1 : 0);
}
