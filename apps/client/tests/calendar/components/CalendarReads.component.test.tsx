import type { WatchEnd } from '@run-my-day/core/sync';
import { act, userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { SessionFake } from '../../_fakes/authentication/session.fake';
import { CalendarApiFake } from '../../_fakes/calendar/calendar-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { watchAppState } from '../../_fixtures/app-state';
import { openProtectedApp, openSignedInScreens } from '../../_fixtures/authentication/app-routes';
import { openDeviceCalendar } from '../../_fixtures/device-data/device-calendar';
import { withWebDocument, withWebPlatform } from '../../_fixtures/web-platform';

describe('calendar reads of the open app', () => {
  it('asks the server for the calendar once when a signed-in user opens the app', async () => {
    const { calendar, server } = await openDeviceCalendar();
    server.holdRead();
    const session = new SessionFake('signed-in');

    await openProtectedApp(createAppClientsFake({ calendarApi: calendar, session }));

    expect(await screen.findByText('Home screen')).toBeOnTheScreen();
    expect(server.readCount).toBe(1);
  });

  it('reads the calendar again on the return to the app, on a page other than Home', async () => {
    const sendAppState = watchAppState();
    const calendarApi = new CalendarApiFake();
    const session = new SessionFake('signed-in');
    const changeStream = { watch: () => new Promise<WatchEnd>(() => undefined) };
    const clients = createAppClientsFake({ calendarApi, session, changeStream });
    await openSignedInScreens(clients, '/routines');
    const readsBefore = calendarApi.readCount;

    await sendAppState('active');

    expect(calendarApi.readCount).toBe(readsBefore + 1);
  });

  it('reads the calendar again when you select the browser window of the app', async () => {
    await withWebDocument(async () => {
      const browserWindow = new EventTarget();
      Object.assign(globalThis.document, { defaultView: browserWindow });
      const calendarApi = new CalendarApiFake();
      const session = new SessionFake('signed-in');
      await openSignedInScreens(createAppClientsFake({ calendarApi, session }), '/routines');
      const readsBefore = calendarApi.readCount;

      await act(async () => browserWindow.dispatchEvent(new Event('focus')));

      expect(calendarApi.readCount).toBe(readsBefore + 1);
    });
  });

  it('reads the calendar again when another page opens a minute after the last read', async () => {
    let now = new Date('2026-12-31T12:00:00.000Z');
    const clock = { now: () => now };
    const calendarApi = new CalendarApiFake();
    const session = new SessionFake('signed-in');
    await openSignedInScreens(createAppClientsFake({ calendarApi, session, clock }), '/routines');
    const user = userEvent.setup();
    const readsBefore = calendarApi.readCount;

    now = new Date('2026-12-31T12:00:59.000Z');
    await user.press(await screen.findByRole('tab', { name: 'Tasks' }));
    const readsAfter59Seconds = calendarApi.readCount;
    now = new Date('2026-12-31T12:01:00.000Z');
    await user.press(await screen.findByRole('tab', { name: 'Routines' }));

    expect(readsAfter59Seconds).toBe(readsBefore);
    expect(calendarApi.readCount).toBe(readsBefore + 1);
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
      calendars: [{ id: 'primary', name: 'ada@example.com' }],
      blocksCalendars: [
        { id: 'primary', name: 'ada@example.com', lastReadAt: '2026-12-18T15:42:00.000Z' },
      ],
    });
    calendarApi.holdRead();
    const session = new SessionFake('signed-in');

    await openSignedInScreens(createAppClientsFake({ calendarApi, session }), '/settings/calendar');
    expect(await screen.findByText('Last read today at 10:42')).toBeOnTheScreen();
    await act(async () =>
      calendarApi.finishHeldRead({
        events: [],
        lastReadAt: '2026-12-18T15:45:00.000Z',
        blocksCalendarReads: [{ id: 'primary', lastReadAt: '2026-12-18T15:45:00.000Z' }],
        daysAhead: 2,
      })
    );

    expect(await screen.findByText('Last read today at 10:45')).toBeOnTheScreen();
  });

  it('shows no last read time after a disconnect when the earlier read had finished', async () => {
    await withWebPlatform(async () => {
      const calendarApi = new CalendarApiFake({
        state: 'connected',
        daysAhead: 2,
        calendars: [{ id: 'primary', name: 'ada@example.com' }],
        blocksCalendars: [
          { id: 'primary', name: 'ada@example.com', lastReadAt: '2026-12-18T15:42:00.000Z' },
        ],
      });
      const session = new SessionFake('signed-in');

      await openSignedInScreens(
        createAppClientsFake({ calendarApi, session }),
        '/settings/calendar'
      );
      const user = userEvent.setup();
      await user.press(await screen.findByRole('button', { name: 'Disconnect Google Calendar' }));

      expect(await screen.findByText('Google Calendar is not connected.')).toBeOnTheScreen();
      expect(screen.queryByText('Last read today at 10:42')).toBeNull();
    });
  });

  it('shows the newest last read time when the Calendar page opens again', async () => {
    const calendarApi = new CalendarApiFake({
      state: 'connected',
      daysAhead: 2,
      calendars: [{ id: 'primary', name: 'ada@example.com' }],
      blocksCalendars: [
        { id: 'primary', name: 'ada@example.com', lastReadAt: '2026-12-18T15:42:00.000Z' },
      ],
    });
    const session = new SessionFake('signed-in');

    await openSignedInScreens(createAppClientsFake({ calendarApi, session }), '/settings/calendar');
    const user = userEvent.setup();
    expect(await screen.findByText('Last read today at 10:42')).toBeOnTheScreen();
    await user.press(screen.getByRole('tab', { name: 'Plan' }));
    calendarApi.status = {
      state: 'connected',
      daysAhead: 2,
      calendars: [{ id: 'primary', name: 'ada@example.com' }],
      blocksCalendars: [
        { id: 'primary', name: 'ada@example.com', lastReadAt: '2026-12-18T15:50:00.000Z' },
      ],
    };
    await user.press(await screen.findByRole('button', { name: 'Account' }));
    await user.press(screen.getByRole('menuitem', { name: 'Settings' }));
    await user.press(await screen.findByRole('link', { name: /^Calendar/ }));

    expect(await screen.findByText('Last read today at 10:50')).toBeOnTheScreen();
  });
});
