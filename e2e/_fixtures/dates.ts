const monthNames = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function dayFromToday(offset: number): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
}

const defaultDayStartsAtHour = 4;

export function dayFromUserToday(offset: number): Date {
  const now = new Date();
  now.setHours(now.getHours() - defaultDayStartsAtHour);
  return addDays(now, offset);
}

export function toIsoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function toDayLabel(date: Date): string {
  return `${monthNames[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

export function toMonthLabel(date: Date): string {
  return `${monthNames[date.getMonth()]} ${date.getFullYear()}`;
}

const weekdayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function toWeekdayName(date: Date): string {
  return weekdayNames[date.getDay()] ?? '';
}

export function toShortWeekdayName(date: Date): string {
  return toWeekdayName(date).slice(0, 3);
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

export function addMonths(date: Date, months: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + months, 1);
}

export function toShortDayLabel(date: Date): string {
  const month = monthNames[date.getMonth()]?.slice(0, 3) ?? '';
  const year = date.getFullYear() === new Date().getFullYear() ? '' : ` ${date.getFullYear()}`;
  return `${month} ${date.getDate()}${year}`;
}

export function toHistoryDayText(date: Date): string {
  const year = date.getFullYear() === new Date().getFullYear() ? '' : ` ${date.getFullYear()}`;
  const month = monthNames[date.getMonth()]?.slice(0, 3) ?? '';
  return `${date.getDate()} ${month}${year}`;
}
