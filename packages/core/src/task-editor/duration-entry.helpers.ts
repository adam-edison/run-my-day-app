import type { DurationParts } from './task-editor.domain';

const MAX_DIGITS = 6;
const SECONDS_PER_MINUTE = 60;
const SECONDS_PER_HOUR = 3600;

export function appendDurationDigit(digits: string, digit: string): string {
  const isLeadingZero = digits === '' && digit === '0';
  const isFull = digits.length === MAX_DIGITS;

  if (isLeadingZero || isFull) {
    return digits;
  }

  return digits + digit;
}

export function deleteDurationDigit(digits: string): string {
  return digits.slice(0, -1);
}

export function toDurationParts(digits: string): DurationParts {
  const padded = digits.padStart(MAX_DIGITS, '0');
  const [hours = 0, minutes = 0, seconds = 0] = padded.match(/\d{2}/g)?.map(Number) ?? [];
  return { hours, minutes, seconds };
}

export function toDurationSeconds(digits: string): number {
  const { hours, minutes, seconds } = toDurationParts(digits);
  return hours * SECONDS_PER_HOUR + minutes * SECONDS_PER_MINUTE + seconds;
}
