import { isClockTime, toTwoDigits } from './due-clock.helpers';

const hoursPerHalfDay = 12;

const typedTimePattern = /^(\d{1,2})(?::?(\d{2}))?\s*(?:([ap])m?)?$/;

export function toFullTime(text: string): string {
  const typed = text.trim().toLowerCase();
  const match = typedTimePattern.exec(typed);

  if (match === null) {
    return text;
  }

  const [, hourText, minuteText = '00', letter] = match;
  const hour = Number(hourText);

  if (letter !== undefined && !isHalfDayHour(hour)) {
    return text;
  }

  const hourOfDay = letter === undefined ? hour : toHourOfDay(hour, letter);
  const time = `${toTwoDigits(hourOfDay)}:${minuteText}`;
  return isClockTime(time) ? time : text;
}

function isHalfDayHour(hour: number): boolean {
  return hour >= 1 && hour <= hoursPerHalfDay;
}

function toHourOfDay(hour: number, letter: string): number {
  const morningHour = hour % hoursPerHalfDay;
  return letter === 'p' ? morningHour + hoursPerHalfDay : morningHour;
}
