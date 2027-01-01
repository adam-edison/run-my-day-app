import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { CalendarApiFake } from '../../_fakes/calendar/calendar-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openSettings } from '../../_fixtures/day-and-time/settings-routes';
import { withWebPlatform } from '../../_fixtures/web-platform';

describe('blocks calendars choice', () => {
  it('lists the Google calendars in the order the server sends, and saves each press while the list stays open', async () => {
    const calendarApi = new CalendarApiFake({
      state: 'connected',
      daysAhead: 2,
      calendars: [
        { id: 'primary', name: 'ada@example.com' },
        { id: 'errands', name: 'Errands' },
        { id: 'workouts', name: 'Workouts' },
      ],
      blocksCalendars: [],
    });

    await openSettings(createAppClientsFake({ calendarApi }), '/settings/calendar');
    const user = userEvent.setup();
    await user.press(
      await screen.findByRole('button', { name: 'Blocks calendars, Choose calendars' })
    );
    const calendars = screen.getAllByRole('checkbox');

    expect(calendars).toHaveLength(3);
    expect(calendars[0]).toHaveTextContent('ada@example.com');
    expect(calendars[1]).toHaveTextContent('Errands');
    expect(calendars[2]).toHaveTextContent('Workouts');

    await user.press(screen.getByRole('checkbox', { name: 'Workouts' }));
    expect(
      await screen.findByRole('button', { name: 'Blocks calendars, Workouts' })
    ).toBeOnTheScreen();
    await user.press(screen.getByRole('checkbox', { name: 'Errands' }));
    expect(
      await screen.findByRole('button', { name: 'Blocks calendars, 2 calendars' })
    ).toBeOnTheScreen();

    expect(screen.getByRole('checkbox', { name: 'Workouts' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Errands' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'ada@example.com' })).not.toBeChecked();
    expect(calendarApi.savedChoices).toEqual([['workouts'], ['workouts', 'errands']]);
  });

  it('shows a last read for each chosen calendar, and none after you remove every calendar', async () => {
    const calendarApi = new CalendarApiFake({
      state: 'connected',
      daysAhead: 2,
      calendars: [
        { id: 'errands', name: 'Errands' },
        { id: 'workouts', name: 'Workouts' },
      ],
      blocksCalendars: [
        { id: 'errands', name: 'Errands', lastReadAt: '2026-12-18T15:42:00.000Z' },
        { id: 'workouts', name: 'Workouts', lastReadAt: '2026-12-18T15:47:00.000Z' },
      ],
    });

    await openSettings(createAppClientsFake({ calendarApi }), '/settings/calendar');
    const user = userEvent.setup();

    expect(await screen.findByText('Last read today at 10:42')).toBeOnTheScreen();
    expect(screen.getByText('Last read today at 10:47')).toBeOnTheScreen();
    expect(screen.queryByRole('alert')).toBeNull();

    await user.press(screen.getByRole('button', { name: 'Blocks calendars, 2 calendars' }));
    await user.press(screen.getByRole('checkbox', { name: 'Errands' }));
    await user.press(screen.getByRole('checkbox', { name: 'Workouts' }));

    expect(
      await screen.findByRole('button', { name: 'Blocks calendars, Choose calendars' })
    ).toBeOnTheScreen();
    expect(screen.queryByText(/Last read/)).toBeNull();
    expect(calendarApi.savedChoices.at(-1)).toEqual([]);
  });

  it('goes back to the saved choice and shows a message in the list and on the page when the server does not save', async () => {
    const calendarApi = new CalendarApiFake({
      state: 'connected',
      daysAhead: 2,
      calendars: [
        { id: 'primary', name: 'ada@example.com' },
        { id: 'errands', name: 'Errands' },
      ],
      blocksCalendars: [{ id: 'primary', name: 'ada@example.com', lastReadAt: null }],
    });
    calendarApi.failsChoose = true;

    await openSettings(createAppClientsFake({ calendarApi }), '/settings/calendar');
    const user = userEvent.setup();
    await user.press(
      await screen.findByRole('button', { name: 'Blocks calendars, ada@example.com' })
    );
    await user.press(screen.getByRole('checkbox', { name: 'Errands' }));

    expect(
      await screen.findAllByText('Your blocks calendars were not saved. Try again.')
    ).toHaveLength(2);
    expect(screen.getByRole('checkbox', { name: 'Errands' })).not.toBeChecked();
    expect(
      screen.getByRole('button', { name: 'Blocks calendars, ada@example.com' })
    ).toBeOnTheScreen();
  });

  it('offers Try again when Google does not send the calendar list', async () => {
    const calendarApi = new CalendarApiFake({ state: 'calendarsUnavailable', daysAhead: 2 });

    await openSettings(createAppClientsFake({ calendarApi }), '/settings/calendar');
    const user = userEvent.setup();
    expect(
      await screen.findByText('Your Google calendars could not be loaded. Try again.')
    ).toBeOnTheScreen();
    calendarApi.status = {
      state: 'connected',
      daysAhead: 2,
      calendars: [{ id: 'primary', name: 'ada@example.com' }],
      blocksCalendars: [],
    };
    await user.press(screen.getByRole('button', { name: 'Try again' }));

    expect(
      await screen.findByRole('button', { name: 'Blocks calendars, Choose calendars' })
    ).toBeOnTheScreen();
    expect(screen.queryByText('Your Google calendars could not be loaded. Try again.')).toBeNull();
  });

  it('asks to connect again when Google no longer accepts the connection', async () => {
    await withWebPlatform(async () => {
      const calendarApi = new CalendarApiFake({ state: 'reconnectNeeded', daysAhead: 2 });

      await openSettings(createAppClientsFake({ calendarApi }), '/settings/calendar');

      expect(
        await screen.findByText(
          'Google no longer accepts the connection. Connect Google Calendar again.'
        )
      ).toBeOnTheScreen();
      expect(screen.getByText('Reconnect needed')).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Connect' })).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Disconnect Google Calendar' })).toBeOnTheScreen();
      expect(screen.queryByRole('button', { name: /Blocks calendars/ })).toBeNull();
      expect(screen.queryByText(/Last read/)).toBeNull();
    });
  });

  it('asks to connect again when Google stops accepting the connection while the list is open', async () => {
    const calendarApi = new CalendarApiFake({
      state: 'connected',
      daysAhead: 2,
      calendars: [{ id: 'workouts', name: 'Workouts' }],
      blocksCalendars: [],
    });

    await openSettings(createAppClientsFake({ calendarApi }), '/settings/calendar');
    const user = userEvent.setup();
    await user.press(
      await screen.findByRole('button', { name: 'Blocks calendars, Choose calendars' })
    );
    calendarApi.status = { state: 'reconnectNeeded', daysAhead: 2 };
    await user.press(screen.getByRole('checkbox', { name: 'Workouts' }));

    expect(
      await screen.findByText(
        'Google no longer accepts the connection. Connect Google Calendar again.'
      )
    ).toBeOnTheScreen();
    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(calendarApi.savedChoices).toEqual([]);
  });
});
