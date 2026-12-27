import type { DeviceMoment } from '../../../src/sync/sync';

export function toMoment(now: string): DeviceMoment {
  return {
    history: [
      {
        effectiveFrom: '2026-01-01T00:00:00.000Z',
        dayStartsAt: '04:00',
        timeZoneMode: 'fixed',
        timeZone: 'UTC',
        firstDayOfWeek: 'monday',
      },
    ],
    now,
    routines: [],
  };
}
