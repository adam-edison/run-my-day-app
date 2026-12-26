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

const defaultDayStartsAtHour = 4;

export function dayFromToday(offset: number): Date {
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

const ordinalSuffixes: Record<number, string> = { 1: 'st', 2: 'nd', 3: 'rd' };

export function toWeekdayName(date: Date): string {
  return weekdayNames[date.getDay()] ?? '';
}

export function toShortWeekdayName(date: Date): string {
  return toWeekdayName(date).slice(0, 3);
}

export function toWeekdayAndOrdinalLabel(date: Date): string {
  const day = date.getDate();
  const isTeen = day >= 11 && day <= 13;
  const suffix = isTeen ? undefined : ordinalSuffixes[day % 10];
  return `${toShortWeekdayName(date)} ${day}${suffix ?? 'th'}`;
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

export function addMonths(date: Date, months: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + months, 1);
}

export function toShortDayLabel(date: Date): string {
  const month = monthNames[date.getMonth()]?.slice(0, 3) ?? '';
  const isThisYear = date.getFullYear() === dayFromToday(0).getFullYear();
  const year = isThisYear ? '' : ` ${date.getFullYear()}`;
  return `${month} ${date.getDate()}${year}`;
}

export function toWeekdayAndDayLabel(date: Date): string {
  return `${toShortWeekdayName(date)}, ${toShortDayLabel(date)}`;
}
