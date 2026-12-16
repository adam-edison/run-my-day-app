import { maxStepLoopCount } from '../task/step-limits.domain';
import { appendDigit } from './digit-entry.helpers';

const MAX_DIGITS = String(maxStepLoopCount).length;

export function appendLoopCountDigit(digits: string, digit: string): string {
  return appendDigit(digits, digit, MAX_DIGITS);
}

export function toLoopCount(digits: string): number {
  return digits === '' ? 0 : Number(digits);
}
