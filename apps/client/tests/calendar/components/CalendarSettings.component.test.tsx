import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { AuthorizationPageFake } from '../../_fakes/calendar/authorization-page.fake';
import { CalendarApiFake, FAKE_AUTHORIZATION_URL } from '../../_fakes/calendar/calendar-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openSettings } from '../../_fixtures/day-and-time/settings-routes';
import { withWebPlatform } from '../../_fixtures/web-platform';

describe('calendar settings', () => {
  it('names every missing server setting and offers no connect button', async () => {
    const calendarApi = new CalendarApiFake({
      state: 'notConfigured',
      missingSettings: [
        'GOOGLE_CLIENT_ID',
        'GOOGLE_CLIENT_SECRET',
        'CALENDAR_TOKEN_ENCRYPTION_KEY',
      ],
    });

    await openSettings(createAppClientsFake({ calendarApi }));

    expect(
      await screen.findByText(
        'Google Calendar needs these server settings: GOOGLE_CLIENT_ID, ' +
          'GOOGLE_CLIENT_SECRET, and CALENDAR_TOKEN_ENCRYPTION_KEY.'
      )
    ).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Connect Google Calendar' })).toBeNull();
  });

  it('names the two missing settings joined by and', async () => {
    const calendarApi = new CalendarApiFake({
      state: 'notConfigured',
      missingSettings: ['GOOGLE_CLIENT_SECRET', 'CALENDAR_TOKEN_ENCRYPTION_KEY'],
    });

    await openSettings(createAppClientsFake({ calendarApi }));

    expect(
      await screen.findByText(
        'Google Calendar needs these server settings: GOOGLE_CLIENT_SECRET and ' +
          'CALENDAR_TOKEN_ENCRYPTION_KEY.'
      )
    ).toBeOnTheScreen();
  });

  it("opens Google's consent page when Connect Google Calendar is pressed", async () => {
    await withWebPlatform(async () => {
      const calendarApi = new CalendarApiFake({ state: 'notConnected' });
      const authorizationPage = new AuthorizationPageFake();

      await openSettings(createAppClientsFake({ calendarApi, authorizationPage }));
      const user = userEvent.setup();
      expect(await screen.findByText('Google Calendar is not connected.')).toBeOnTheScreen();
      await user.press(screen.getByRole('button', { name: 'Connect Google Calendar' }));

      expect(await screen.findByText('Opening Google…')).toBeOnTheScreen();
      expect(authorizationPage.openedAddresses).toEqual([FAKE_AUTHORIZATION_URL]);
    });
  });

  it('shows a message and keeps the connect button when the server does not start a connection', async () => {
    await withWebPlatform(async () => {
      const calendarApi = new CalendarApiFake({ state: 'notConnected' });
      calendarApi.failsStart = true;

      await openSettings(createAppClientsFake({ calendarApi }));
      const user = userEvent.setup();
      await user.press(await screen.findByRole('button', { name: 'Connect Google Calendar' }));

      expect(
        await screen.findByText('Google Calendar could not be connected. Try again.')
      ).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Connect Google Calendar' })).toBeEnabled();
    });
  });

  it('shows the connection and disconnects it when Disconnect is pressed', async () => {
    await withWebPlatform(async () => {
      const calendarApi = new CalendarApiFake({
        state: 'connected',
        daysAhead: 2,
        lastReadAt: null,
        calendars: [{ id: 'primary', name: 'ada@example.com' }],
        blocksCalendar: null,
      });

      await openSettings(createAppClientsFake({ calendarApi }));
      const user = userEvent.setup();
      expect(await screen.findByText('Google Calendar is connected.')).toBeOnTheScreen();
      await user.press(screen.getByRole('button', { name: 'Disconnect Google Calendar' }));

      expect(await screen.findByText('Google Calendar is not connected.')).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Connect Google Calendar' })).toBeOnTheScreen();
      expect(calendarApi.disconnectCount).toBe(1);
    });
  });

  it('keeps the connection and shows a message when the server does not disconnect', async () => {
    const calendarApi = new CalendarApiFake({
      state: 'connected',
      daysAhead: 2,
      lastReadAt: null,
      calendars: [{ id: 'primary', name: 'ada@example.com' }],
      blocksCalendar: null,
    });
    calendarApi.failsDisconnect = true;

    await openSettings(createAppClientsFake({ calendarApi }));
    const user = userEvent.setup();
    await user.press(await screen.findByRole('button', { name: 'Disconnect Google Calendar' }));

    expect(
      await screen.findByText('Google Calendar could not be disconnected. Try again.')
    ).toBeOnTheScreen();
    expect(screen.getByText('Google Calendar is connected.')).toBeOnTheScreen();
  });

  it('explains a refused permission after Google sends the browser back', async () => {
    const calendarApi = new CalendarApiFake({ state: 'notConnected' });

    await openSettings(createAppClientsFake({ calendarApi }), '/settings?calendar=denied');

    expect(
      await screen.findByText(
        'Google Calendar was not connected, because you did not allow access.'
      )
    ).toBeOnTheScreen();
  });

  it('shows no message after Google sends the browser back connected', async () => {
    const calendarApi = new CalendarApiFake({
      state: 'connected',
      daysAhead: 2,
      lastReadAt: null,
      calendars: [{ id: 'primary', name: 'ada@example.com' }],
      blocksCalendar: null,
    });

    await openSettings(createAppClientsFake({ calendarApi }), '/settings?calendar=connected');

    expect(await screen.findByText('Google Calendar is connected.')).toBeOnTheScreen();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('asks to connect from the web app on a phone and offers no connect button', async () => {
    const calendarApi = new CalendarApiFake({ state: 'notConnected' });

    await openSettings(createAppClientsFake({ calendarApi }));

    expect(await screen.findByText('Connect Google Calendar from the web app.')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Connect Google Calendar' })).toBeNull();
  });

  it('names the server settings to check when Google refuses the Google client', async () => {
    await withWebPlatform(async () => {
      const calendarApi = new CalendarApiFake({ state: 'clientRefused', daysAhead: 2 });

      await openSettings(createAppClientsFake({ calendarApi }));

      expect(
        await screen.findByText(
          "Google does not accept this server's Google client ID or secret. " +
            'Check GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in the server settings.'
        )
      ).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Disconnect Google Calendar' })).toBeOnTheScreen();
      expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
      expect(screen.queryByRole('button', { name: 'Connect Google Calendar' })).toBeNull();
      expect(screen.queryByRole('button', { name: /Blocks calendar/ })).toBeNull();
    });
  });

  it('names the server settings to check when Google refused the client during connecting', async () => {
    const calendarApi = new CalendarApiFake({ state: 'notConnected' });

    await openSettings(createAppClientsFake({ calendarApi }), '/settings?calendar=clientRefused');

    expect(
      await screen.findByText(
        "Google Calendar was not connected, because Google does not accept this server's Google " +
          'client ID or secret. Check GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in the ' +
          'server settings.'
      )
    ).toBeOnTheScreen();
  });
});

describe('last read line', () => {
  it('shows midnight with two-digit hours', async () => {
    const calendarApi = new CalendarApiFake({
      state: 'connected',
      daysAhead: 2,
      lastReadAt: '2026-12-18T05:40:00.000Z',
      calendars: [{ id: 'primary', name: 'ada@example.com' }],
      blocksCalendar: { id: 'primary', name: 'ada@example.com' },
    });

    await openSettings(createAppClientsFake({ calendarApi }));

    expect(await screen.findByText('Last read at 00:40')).toBeOnTheScreen();
  });

  it('shows not read yet when there is no read', async () => {
    const calendarApi = new CalendarApiFake({
      state: 'connected',
      daysAhead: 2,
      lastReadAt: null,
      calendars: [{ id: 'primary', name: 'ada@example.com' }],
      blocksCalendar: { id: 'primary', name: 'ada@example.com' },
    });

    await openSettings(createAppClientsFake({ calendarApi }));

    expect(await screen.findByText('Not read yet')).toBeOnTheScreen();
  });

  it('shows the time for a read today', async () => {
    const calendarApi = new CalendarApiFake({
      state: 'connected',
      daysAhead: 2,
      lastReadAt: '2026-12-18T15:42:00.000Z',
      calendars: [{ id: 'primary', name: 'ada@example.com' }],
      blocksCalendar: { id: 'primary', name: 'ada@example.com' },
    });

    await openSettings(createAppClientsFake({ calendarApi }));

    expect(await screen.findByText('Last read at 10:42')).toBeOnTheScreen();
  });

  it('shows the date and time for a read on an earlier day', async () => {
    const calendarApi = new CalendarApiFake({
      state: 'connected',
      daysAhead: 2,
      lastReadAt: '2026-12-17T15:42:00.000Z',
      calendars: [{ id: 'primary', name: 'ada@example.com' }],
      blocksCalendar: { id: 'primary', name: 'ada@example.com' },
    });

    await openSettings(createAppClientsFake({ calendarApi }));

    expect(await screen.findByText('Last read Dec 17 at 10:42')).toBeOnTheScreen();
  });
});
