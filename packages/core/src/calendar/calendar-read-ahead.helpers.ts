import { daysAheadSchema } from './calendar.domain';

const WHOLE_NUMBER_PATTERN = /^\d+$/;

export function toDaysAhead(text: string): number {
  const trimmed = text.trim();
  return WHOLE_NUMBER_PATTERN.test(trimmed) ? Number(trimmed) : Number.NaN;
}

export function isDaysAheadAllowed(daysAhead: number): boolean {
  return daysAheadSchema.safeParse(daysAhead).success;
}
