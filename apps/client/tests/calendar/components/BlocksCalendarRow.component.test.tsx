import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { CalendarApiFake } from '../../_fakes/calendar/calendar-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openSettings } from '../../_fixtures/day-and-time/settings-routes';
import { withWebPlatform } from '../../_fixtures/web-platform';

describe('blocks calendar choice', () => {
  it('lists the Google calendars in the order the server sends and saves the chosen one', async () => {
    const calendarApi = new CalendarApiFake({
      state: 'connected',
      daysAhead: 2,
      lastReadAt: null,
      calendars: [
        { id: 'primary', name: 'ada@example.com' },
        { id: 'errands', name: 'Errands' },
        { id: 'workouts', name: 'Workouts' },
      ],
      blocksCalendar: null,
    });

    await openSettings(createAppClientsFake({ calendarApi }), '/settings/calendar');
    const user = userEvent.setup();
    await user.press(
      await screen.findByRole('button', { name: 'Blocks calendar, Choose a calendar' })
    );
    const calendars = screen.getAllByRole('menuitem');

    expect(calendars).toHaveLength(3);
    expect(calendars[0]).toHaveTextContent('ada@example.com');
    expect(calendars[1]).toHaveTextContent('Errands');
    expect(calendars[2]).toHaveTextContent('Workouts');

    await user.press(screen.getByRole('menuitem', { name: 'Workouts' }));

    expect(
      await screen.findByRole('button', { name: 'Blocks calendar, Workouts' })
    ).toBeOnTheScreen();
    expect(calendarApi.chosenCalendarIds).toEqual(['workouts']);
  });

  it('shows the saved blocks calendar when the Calendar page opens', async () => {
    const calendarApi = new CalendarApiFake({
      state: 'connected',
      daysAhead: 2,
      lastReadAt: null,
      calendars: [
        { id: 'primary', name: 'ada@example.com' },
        { id: 'workouts', name: 'Workouts' },
      ],
      blocksCalendar: { id: 'workouts', name: 'Workouts' },
    });

    await openSettings(createAppClientsFake({ calendarApi }), '/settings/calendar');

    expect(
      await screen.findByRole('button', { name: 'Blocks calendar, Workouts' })
    ).toBeOnTheScreen();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('names a blocks calendar that is no longer in the Google calendar list and asks for another', async () => {
    const calendarApi = new CalendarApiFake({
      state: 'connected',
      daysAhead: 2,
      lastReadAt: null,
      calendars: [
        { id: 'primary', name: 'ada@example.com' },
        { id: 'errands', name: 'Errands' },
      ],
      blocksCalendar: { id: 'workouts', name: 'Workouts' },
    });

    await openSettings(createAppClientsFake({ calendarApi }), '/settings/calendar');
    const user = userEvent.setup();

    expect(
      await screen.findByText(
        'Your blocks calendar "Workouts" is no longer in your Google calendars. ' +
          'Choose another blocks calendar.'
      )
    ).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Blocks calendar, Choose a calendar' }));
    await user.press(screen.getByRole('menuitem', { name: 'Errands' }));

    expect(
      await screen.findByRole('button', { name: 'Blocks calendar, Errands' })
    ).toBeOnTheScreen();
    expect(screen.queryByText(/is no longer in your Google calendars/)).toBeNull();
  });

  it('explains a calendar removed at Google while the list was open', async () => {
    const calendarApi = new CalendarApiFake({
      state: 'connected',
      daysAhead: 2,
      lastReadAt: null,
      calendars: [
        { id: 'primary', name: 'ada@example.com' },
        { id: 'errands', name: 'Errands' },
      ],
      blocksCalendar: null,
    });

    await openSettings(createAppClientsFake({ calendarApi }), '/settings/calendar');
    const user = userEvent.setup();
    await user.press(
      await screen.findByRole('button', { name: 'Blocks calendar, Choose a calendar' })
    );
    calendarApi.status = {
      state: 'connected',
      daysAhead: 2,
      lastReadAt: null,
      calendars: [{ id: 'primary', name: 'ada@example.com' }],
      blocksCalendar: null,
    };
    await user.press(screen.getByRole('menuitem', { name: 'Errands' }));

    expect(
      await screen.findByText(
        'That calendar is no longer in your Google calendars. Choose another.'
      )
    ).toBeOnTheScreen();
    await user.press(
      await screen.findByRole('button', { name: 'Blocks calendar, Choose a calendar' })
    );
    expect(screen.getAllByRole('menuitem')).toHaveLength(1);
  });

  it('keeps the earlier choice and shows a message when the server does not save', async () => {
    const calendarApi = new CalendarApiFake({
      state: 'connected',
      daysAhead: 2,
      lastReadAt: null,
      calendars: [
        { id: 'primary', name: 'ada@example.com' },
        { id: 'errands', name: 'Errands' },
      ],
      blocksCalendar: { id: 'primary', name: 'ada@example.com' },
    });
    calendarApi.failsChoose = true;

    await openSettings(createAppClientsFake({ calendarApi }), '/settings/calendar');
    const user = userEvent.setup();
    await user.press(
      await screen.findByRole('button', { name: 'Blocks calendar, ada@example.com' })
    );
    await user.press(screen.getByRole('menuitem', { name: 'Errands' }));

    expect(
      await screen.findByText('Your blocks calendar was not saved. Try again.')
    ).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: 'Blocks calendar, ada@example.com' })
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
      lastReadAt: null,
      calendars: [{ id: 'primary', name: 'ada@example.com' }],
      blocksCalendar: null,
    };
    await user.press(screen.getByRole('button', { name: 'Try again' }));

    expect(
      await screen.findByRole('button', { name: 'Blocks calendar, Choose a calendar' })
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
      expect(screen.queryByRole('button', { name: /Blocks calendar/ })).toBeNull();
      expect(screen.queryByText('Last read')).toBeNull();
    });
  });

  it('asks to connect again when Google stops accepting the connection while the list is open', async () => {
    const calendarApi = new CalendarApiFake({
      state: 'connected',
      daysAhead: 2,
      lastReadAt: null,
      calendars: [{ id: 'workouts', name: 'Workouts' }],
      blocksCalendar: null,
    });

    await openSettings(createAppClientsFake({ calendarApi }), '/settings/calendar');
    const user = userEvent.setup();
    await user.press(
      await screen.findByRole('button', { name: 'Blocks calendar, Choose a calendar' })
    );
    calendarApi.status = { state: 'reconnectNeeded', daysAhead: 2 };
    await user.press(screen.getByRole('menuitem', { name: 'Workouts' }));

    expect(
      await screen.findByText(
        'Google no longer accepts the connection. Connect Google Calendar again.'
      )
    ).toBeOnTheScreen();
    expect(calendarApi.chosenCalendarIds).toEqual([]);
  });
});
