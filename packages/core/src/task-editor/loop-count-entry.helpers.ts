import { appendDigit } from './digit-entry.helpers';

const MAX_DIGITS = 9;

export function appendLoopCountDigit(digits: string, digit: string): string {
  return appendDigit(digits, digit, MAX_DIGITS);
}
