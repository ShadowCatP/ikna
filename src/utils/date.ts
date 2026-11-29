const MINUTES_PER_HOUR = 60;
const MINUTES_PER_DAY = 24 * MINUTES_PER_HOUR;

export function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60_000);
}

export function isDue(isoString: string, now = Date.now()): boolean {
  return Date.parse(isoString) <= now;
}

export function formatReviewInterval(minutes: number): string {
  if (minutes < MINUTES_PER_HOUR) return `${minutes} min`;

  const days = Math.floor(minutes / MINUTES_PER_DAY);
  const hours = Math.floor((minutes % MINUTES_PER_DAY) / MINUTES_PER_HOUR);
  const remainingMinutes = minutes % MINUTES_PER_HOUR;
  const parts: string[] = [];

  if (days) parts.push(`${days} ${days === 1 ? 'day' : 'days'}`);
  if (hours) parts.push(`${hours} hr`);
  if (remainingMinutes) parts.push(`${remainingMinutes} min`);

  return parts.join(' ');
}

export function formatNextReviewDate(isoString: string, now: number): string {
  const dueDate = new Date(isoString);
  const minutesUntil = Math.ceil((dueDate.getTime() - now) / 60_000);

  if (minutesUntil <= 0) return 'today';
  if (minutesUntil <= 60) return `in ${Math.max(1, minutesUntil)} min`;

  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const dueDay = new Date(dueDate);
  dueDay.setHours(0, 0, 0, 0);

  if (dueDay.getTime() === today.getTime()) return 'later today';

  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  if (dueDay.getTime() === tomorrow.getTime()) return 'tomorrow';

  return dueDate.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });
}

export function formatElapsedTime(durationMs: number): string {
  const totalSeconds = Math.floor(Math.max(0, durationMs) / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const twoDigits = (value: number) => String(value).padStart(2, '0');

  return hours > 0
    ? `${hours}:${twoDigits(minutes)}:${twoDigits(seconds)}`
    : `${minutes}:${twoDigits(seconds)}`;
}

export function formatRelativeTime(isoString: string | null): string {
  if (!isoString) return 'Never';
  const diffSec = Math.max(
    0,
    Math.floor((Date.now() - Date.parse(isoString)) / 1000)
  );
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} min ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} hr ago`;
  return `${Math.floor(diffHr / 24)} d ago`;
}
