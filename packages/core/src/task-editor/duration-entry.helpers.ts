import { maxStepEstimateSeconds } from '../task/task.domain';
import type { DurationParts } from './step-draft.domain';

const MAX_DIGITS = 6;
const SECONDS_PER_MINUTE = 60;
const SECONDS_PER_HOUR = 3600;
const UNITS = ['h', 'm', 's'];

export function appendDurationDigit(digits: string, digit: string): string {
  const isLeadingZero = digits === '' && digit === '0';
  const isFull = digits.length === MAX_DIGITS;

  if (isLeadingZero || isFull) {
    return digits;
  }

  return digits + digit;
}

export function appendEstimateDigit(digits: string, digit: string): string {
  const typed = appendDurationDigit(digits, digit);
  return toDurationSeconds(typed) > maxStepEstimateSeconds ? digits : typed;
}

export function deleteDurationDigit(digits: string): string {
  return digits.slice(0, -1);
}

export function toDurationParts(digits: string): DurationParts {
  const padded = digits.padStart(MAX_DIGITS, '0');
  const [hours = 0, minutes = 0, seconds = 0] = padded.match(/\d{2}/g)?.map(Number) ?? [];
  return { hours, minutes, seconds };
}

export function formatDurationDigits(digits: string): string {
  const { hours, minutes, seconds } = toDurationParts(digits);
  return [hours, minutes, seconds].map((part, index) => `${pad(part)}${UNITS[index]}`).join(' ');
}

export function toDurationSeconds(digits: string): number {
  const { hours, minutes, seconds } = toDurationParts(digits);
  return hours * SECONDS_PER_HOUR + minutes * SECONDS_PER_MINUTE + seconds;
}

export function toDurationDigits(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / SECONDS_PER_HOUR);
  const minutes = Math.floor((totalSeconds % SECONDS_PER_HOUR) / SECONDS_PER_MINUTE);
  const seconds = totalSeconds % SECONDS_PER_MINUTE;
  const digits = [hours, minutes, seconds].map(pad).join('');
  return digits.replace(/^0+/, '');
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}
