import type { Page } from '@playwright/test';

export const HOUR = 3_600_000;

export interface CalendarReadBody {
  events: Array<{ googleEventId: string; kind: string }>;
  lastReadAt: string | null;
}

interface TimedEvent {
  id: string;
  summary: string;
  startHours: number;
  endHours: number;
}

export function timed({ id, summary, startHours, endHours }: TimedEvent) {
  return { id, summary, start: hoursFromNow(startHours), end: hoursFromNow(endHours) };
}

export function dateAfterHours(hours: number): string {
  return new Date(Date.now() + hours * HOUR).toISOString().slice(0, 10);
}

export async function readEvents(page: Page): Promise<CalendarReadBody> {
  const response = await page.request.post('/api/calendar/events/reads', {
    headers: { 'X-CSRF-Token': 'orpc' },
    data: {},
  });
  return (await response.json()) as CalendarReadBody;
}

export function toIds(body: CalendarReadBody): string[] {
  return body.events.map(event => event.googleEventId);
}

function hoursFromNow(hours: number): { dateTime: string } {
  return { dateTime: new Date(Date.now() + hours * HOUR).toISOString() };
}
