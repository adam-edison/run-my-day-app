import { describe, expect, it } from 'vitest';

import { toDueCalendarSettings } from '../../src/due-dialog/due-dialog';

describe('due calendar settings', () => {
  it('takes today by the calendar in the settings time zone, not by the day start', () => {
    const settings = toDueCalendarSettings({
      dayAndTimeHistory: [
        {
          effectiveFrom: '2026-12-01T00:00:00.000Z',
          dayStartsAt: '04:00',
          timeZoneMode: 'fixed',
          timeZone: 'America/New_York',
          firstDayOfWeek: 'sunday',
        },
      ],
      deviceTimeZone: 'Asia/Tokyo',
      now: '2026-12-18T06:00:00.000Z',
    });

    expect(settings).toEqual({ today: '2026-12-18', firstDayOfWeek: 'sunday' });
  });

  it('uses the device time zone and Monday before the settings load', () => {
    const settings = toDueCalendarSettings({
      dayAndTimeHistory: [],
      deviceTimeZone: 'Asia/Tokyo',
      now: '2026-12-18T20:00:00.000Z',
    });

    expect(settings).toEqual({ today: '2026-12-19', firstDayOfWeek: 'monday' });
  });
});
