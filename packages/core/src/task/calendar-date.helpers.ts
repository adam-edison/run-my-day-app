import { z } from 'zod';

const calendarDateSchema = z.iso.date();

export function isCalendarDate(text: string): boolean {
  return calendarDateSchema.safeParse(text).success;
}
