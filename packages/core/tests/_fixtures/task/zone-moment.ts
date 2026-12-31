import type { CompletionMoment } from '../../../src/task/task.domain';

export function toZoneMoment(timeZone: string, now: string): CompletionMoment & { routines: [] } {
  return {
    history: [
      {
        effectiveFrom: '2026-01-01T00:00:00.000Z',
        dayStartsAt: '04:00',
        timeZoneMode: 'fixed',
        timeZone,
        firstDayOfWeek: 'monday',
      },
    ],
    now,
    routines: [],
  };
}
