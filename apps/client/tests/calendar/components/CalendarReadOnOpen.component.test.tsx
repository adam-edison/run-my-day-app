import { act, userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { SessionFake } from '../../_fakes/authentication/session.fake';
import { CalendarApiFake } from '../../_fakes/calendar/calendar-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openProtectedApp, openSignedInScreens } from '../../_fixtures/authentication/app-routes';
import { openDeviceCalendar } from '../../_fixtures/device-data/device-calendar';
import { withWebPlatform } from '../../_fixtures/web-platform';

describe('calendar read when the app opens', () => {
  it('asks the server for the calendar once when a signed-in user opens the app', async () => {
    const { calendar, server } = await openDeviceCalendar();
    server.holdRead();
    const session = new SessionFake('signed-in');

    await openProtectedApp(createAppClientsFake({ calendarApi: calendar, session }));

    expect(await screen.findByText('Home screen')).toBeOnTheScreen();
    expect(server.readCount).toBe(1);
  });

  it('reads nothing while the user is signed out', async () => {
    const calendarApi = new CalendarApiFake();
    const session = new SessionFake('signed-out');

    await openProtectedApp(createAppClientsFake({ calendarApi, session }));

    expect(await screen.findByText('Sign-in screen')).toBeOnTheScreen();
    expect(calendarApi.readCount).toBe(0);
  });

  it('shows the new time on the Calendar page when the read finishes after the page loaded', async () => {
    const calendarApi = new CalendarApiFake({
      state: 'connected',
      daysAhead: 2,
      lastReadAt: '2026-12-18T15:42:00.000Z',
      calendars: [{ id: 'primary', name: 'ada@example.com' }],
      blocksCalendar: { id: 'primary', name: 'ada@example.com' },
    });
    calendarApi.holdRead();
    const session = new SessionFake('signed-in');

    await openSignedInScreens(createAppClientsFake({ calendarApi, session }), '/settings/calendar');
    expect(await screen.findByText('today at 10:42')).toBeOnTheScreen();
    await act(async () =>
      calendarApi.finishHeldRead({
        events: [],
        lastReadAt: '2026-12-18T15:45:00.000Z',
        daysAhead: 2,
      })
    );

    expect(await screen.findByText('today at 10:45')).toBeOnTheScreen();
  });

  it('shows no last read time after a disconnect when the earlier read had finished', async () => {
    await withWebPlatform(async () => {
      const calendarApi = new CalendarApiFake({
        state: 'connected',
        daysAhead: 2,
        lastReadAt: '2026-12-18T15:42:00.000Z',
        calendars: [{ id: 'primary', name: 'ada@example.com' }],
        blocksCalendar: { id: 'primary', name: 'ada@example.com' },
      });
      const session = new SessionFake('signed-in');

      await openSignedInScreens(
        createAppClientsFake({ calendarApi, session }),
        '/settings/calendar'
      );
      const user = userEvent.setup();
      await user.press(await screen.findByRole('button', { name: 'Disconnect Google Calendar' }));

      expect(await screen.findByText('Google Calendar is not connected.')).toBeOnTheScreen();
      expect(screen.queryByText('today at 10:42')).toBeNull();
    });
  });

  it('shows the newest last read time without another read when the Calendar page opens again', async () => {
    const calendarApi = new CalendarApiFake({
      state: 'connected',
      daysAhead: 2,
      lastReadAt: '2026-12-18T15:42:00.000Z',
      calendars: [{ id: 'primary', name: 'ada@example.com' }],
      blocksCalendar: { id: 'primary', name: 'ada@example.com' },
    });
    const session = new SessionFake('signed-in');

    await openSignedInScreens(createAppClientsFake({ calendarApi, session }), '/settings/calendar');
    const user = userEvent.setup();
    expect(await screen.findByText('today at 10:42')).toBeOnTheScreen();
    const readsBefore = calendarApi.readCount;
    await user.press(screen.getByRole('tab', { name: 'Plan' }));
    calendarApi.status = {
      state: 'connected',
      daysAhead: 2,
      lastReadAt: '2026-12-18T15:50:00.000Z',
      calendars: [{ id: 'primary', name: 'ada@example.com' }],
      blocksCalendar: { id: 'primary', name: 'ada@example.com' },
    };
    await user.press(await screen.findByRole('button', { name: 'Account' }));
    await user.press(screen.getByRole('menuitem', { name: 'Settings' }));
    await user.press(await screen.findByRole('link', { name: /^Calendar/ }));

    expect(await screen.findByText('today at 10:50')).toBeOnTheScreen();
    expect(calendarApi.readCount).toBe(readsBefore);
  });
});
