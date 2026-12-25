const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export function describeTime(isoTime: string): string {
  const time = new Date(isoTime);
  const clock = time.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  return `${describeDay(time)}, ${clock}`;
}

export function describeAge(isoTime: string): string {
  const age = Date.now() - Date.parse(isoTime);

  if (age < MINUTE) {
    return 'just now';
  }

  if (age < HOUR) {
    return countUnits(age / MINUTE, 'minute');
  }

  return age < DAY ? countUnits(age / HOUR, 'hour') : countUnits(age / DAY, 'day');
}

export function describeDate(isoTime: string): string {
  return new Date(isoTime).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function describeDay(time: Date): string {
  const today = new Date();
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);

  if (time.toDateString() === today.toDateString()) {
    return 'today';
  }

  return time.toDateString() === yesterday.toDateString()
    ? 'yesterday'
    : describeDate(time.toISOString());
}

function countUnits(amount: number, unit: string): string {
  const count = Math.floor(amount);
  return `${count} ${unit}${count === 1 ? '' : 's'} ago`;
}
