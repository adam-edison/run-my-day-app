import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { CalendarApiFake } from '../../_fakes/calendar/calendar-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openSettings } from '../../_fixtures/day-and-time/settings-routes';

describe('blocks calendars that are gone from Google', () => {
  it('keeps a calendar that is gone from Google last in the list until you remove it', async () => {
    const calendarApi = new CalendarApiFake({
      state: 'connected',
      daysAhead: 2,
      calendars: [
        { id: 'primary', name: 'ada@example.com' },
        { id: 'errands', name: 'Errands' },
      ],
      blocksCalendars: [
        { id: 'errands', name: 'Errands', lastReadAt: null },
        { id: 'workouts', name: 'Workouts', lastReadAt: null },
      ],
    });

    await openSettings(createAppClientsFake({ calendarApi }), '/settings/calendar');
    const user = userEvent.setup();

    expect(
      await screen.findByText(
        'Your blocks calendar "Workouts" is no longer in your Google calendars. ' +
          'Remove it from your blocks calendars.'
      )
    ).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Blocks calendars, 2 calendars' }));
    const gone = screen.getByRole('checkbox', { name: 'Workouts, No longer in Google' });
    expect(screen.getAllByRole('checkbox').at(-1)).toBe(gone);
    expect(gone).toBeChecked();
    await user.press(gone);

    expect(
      await screen.findByRole('button', { name: 'Blocks calendars, Errands' })
    ).toBeOnTheScreen();
    expect(screen.getAllByRole('checkbox')).toHaveLength(2);
    expect(screen.queryByText(/no longer in your Google calendars/)).toBeNull();
  });

  it('names every blocks calendar that is gone from Google', async () => {
    const calendarApi = new CalendarApiFake({
      state: 'connected',
      daysAhead: 2,
      calendars: [{ id: 'primary', name: 'ada@example.com' }],
      blocksCalendars: [
        { id: 'errands', name: 'Errands', lastReadAt: null },
        { id: 'workouts', name: 'Workouts', lastReadAt: null },
      ],
    });

    await openSettings(createAppClientsFake({ calendarApi }), '/settings/calendar');

    expect(
      await screen.findByText(
        'Your blocks calendars "Errands" and "Workouts" are no longer in your Google calendars. ' +
          'Remove them from your blocks calendars.'
      )
    ).toBeOnTheScreen();
  });

  it('explains a calendar removed at Google while the list was open', async () => {
    const calendarApi = new CalendarApiFake({
      state: 'connected',
      daysAhead: 2,
      calendars: [
        { id: 'primary', name: 'ada@example.com' },
        { id: 'errands', name: 'Errands' },
      ],
      blocksCalendars: [],
    });

    await openSettings(createAppClientsFake({ calendarApi }), '/settings/calendar');
    const user = userEvent.setup();
    await user.press(
      await screen.findByRole('button', { name: 'Blocks calendars, Choose calendars' })
    );
    calendarApi.status = {
      state: 'connected',
      daysAhead: 2,
      calendars: [{ id: 'primary', name: 'ada@example.com' }],
      blocksCalendars: [],
    };
    await user.press(screen.getByRole('checkbox', { name: 'Errands' }));

    expect(
      await screen.findAllByText(
        'That calendar is no longer in your Google calendars. Choose another.'
      )
    ).toHaveLength(2);
    expect(screen.getAllByRole('checkbox')).toHaveLength(1);
  });
});
