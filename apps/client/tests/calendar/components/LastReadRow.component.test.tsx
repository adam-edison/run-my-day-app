import { screen } from 'expo-router/testing-library';

import { CalendarApiFake } from '../../_fakes/calendar/calendar-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openSettings } from '../../_fixtures/day-and-time/settings-routes';

describe('last read row', () => {
  it('shows midnight with two-digit hours', async () => {
    const calendarApi = new CalendarApiFake({
      state: 'connected',
      daysAhead: 2,
      calendars: [{ id: 'primary', name: 'ada@example.com' }],
      blocksCalendars: [
        { id: 'primary', name: 'ada@example.com', lastReadAt: '2026-12-18T05:40:00.000Z' },
      ],
    });

    await openSettings(createAppClientsFake({ calendarApi }), '/settings/calendar');

    expect(await screen.findByText('Last read today at 00:40')).toBeOnTheScreen();
  });

  it('shows not read yet when there is no read', async () => {
    const calendarApi = new CalendarApiFake({
      state: 'connected',
      daysAhead: 2,
      calendars: [{ id: 'primary', name: 'ada@example.com' }],
      blocksCalendars: [{ id: 'primary', name: 'ada@example.com', lastReadAt: null }],
    });

    await openSettings(createAppClientsFake({ calendarApi }), '/settings/calendar');

    expect(await screen.findByText('Not read yet')).toBeOnTheScreen();
  });

  it('shows the time for a read today', async () => {
    const calendarApi = new CalendarApiFake({
      state: 'connected',
      daysAhead: 2,
      calendars: [{ id: 'primary', name: 'ada@example.com' }],
      blocksCalendars: [
        { id: 'primary', name: 'ada@example.com', lastReadAt: '2026-12-18T15:42:00.000Z' },
      ],
    });

    await openSettings(createAppClientsFake({ calendarApi }), '/settings/calendar');

    expect(await screen.findByText('Last read today at 10:42')).toBeOnTheScreen();
  });

  it('shows the date and time for a read on an earlier day', async () => {
    const calendarApi = new CalendarApiFake({
      state: 'connected',
      daysAhead: 2,
      calendars: [{ id: 'primary', name: 'ada@example.com' }],
      blocksCalendars: [
        { id: 'primary', name: 'ada@example.com', lastReadAt: '2026-12-17T15:42:00.000Z' },
      ],
    });

    await openSettings(createAppClientsFake({ calendarApi }), '/settings/calendar');

    expect(await screen.findByText('Last read Dec 17 at 10:42')).toBeOnTheScreen();
  });
});
