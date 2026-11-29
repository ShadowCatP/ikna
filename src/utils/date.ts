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
