import { describe, expect, it } from 'vitest';

import { toDueCalendarSettings } from '../../src/due-dialog/due-dialog';

describe('due calendar settings', () => {
  it('keeps today at the day before until the day starts at 4:00 in the settings time zone', () => {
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

    expect(settings).toMatchObject({ today: '2026-12-17', firstDayOfWeek: 'sunday' });
  });

  it('uses the device time zone and Monday before the settings load', () => {
    const settings = toDueCalendarSettings({
      dayAndTimeHistory: [],
      deviceTimeZone: 'Asia/Tokyo',
      now: '2026-12-18T20:00:00.000Z',
    });

    expect(settings).toMatchObject({ today: '2026-12-19', firstDayOfWeek: 'monday' });
  });
});
