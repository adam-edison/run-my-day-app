import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { AuthorizationPageFake } from '../../_fakes/calendar/authorization-page.fake';
import { CalendarApiFake, FAKE_AUTHORIZATION_URL } from '../../_fakes/calendar/calendar-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openSettings } from '../../_fixtures/day-and-time/settings-routes';
import { withWebPlatform } from '../../_fixtures/web-platform';

describe('calendar page', () => {
  it('names every missing server setting and offers no button to connect', async () => {
    const calendarApi = new CalendarApiFake({
      state: 'notConfigured',
      missingSettings: [
        'GOOGLE_CLIENT_ID',
        'GOOGLE_CLIENT_SECRET',
        'CALENDAR_TOKEN_ENCRYPTION_KEY',
      ],
    });

    await openSettings(createAppClientsFake({ calendarApi }), '/settings/calendar');

    expect(
      await screen.findByText(
        'Google Calendar needs these server settings: GOOGLE_CLIENT_ID, ' +
          'GOOGLE_CLIENT_SECRET, and CALENDAR_TOKEN_ENCRYPTION_KEY.'
      )
    ).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /Google Calendar/ })).toBeNull();
  });

  it('names the two missing settings joined by and', async () => {
    const calendarApi = new CalendarApiFake({
      state: 'notConfigured',
      missingSettings: ['GOOGLE_CLIENT_SECRET', 'CALENDAR_TOKEN_ENCRYPTION_KEY'],
    });

    await openSettings(createAppClientsFake({ calendarApi }), '/settings/calendar');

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

      await openSettings(
        createAppClientsFake({ calendarApi, authorizationPage }),
        '/settings/calendar'
      );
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

      await openSettings(createAppClientsFake({ calendarApi }), '/settings/calendar');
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

      await openSettings(createAppClientsFake({ calendarApi }), '/settings/calendar');
      const user = userEvent.setup();
      expect(await screen.findByText('Connected')).toBeOnTheScreen();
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

    await openSettings(createAppClientsFake({ calendarApi }), '/settings/calendar');
    const user = userEvent.setup();
    await user.press(await screen.findByRole('button', { name: 'Disconnect Google Calendar' }));

    expect(
      await screen.findByText('Google Calendar could not be disconnected. Try again.')
    ).toBeOnTheScreen();
    expect(screen.getByText('Connected')).toBeOnTheScreen();
  });

  it('shows no message after Google sends the browser back connected', async () => {
    const calendarApi = new CalendarApiFake({
      state: 'connected',
      daysAhead: 2,
      lastReadAt: null,
      calendars: [{ id: 'primary', name: 'ada@example.com' }],
      blocksCalendar: null,
    });

    await openSettings(
      createAppClientsFake({ calendarApi }),
      '/settings/calendar?calendar=connected'
    );

    expect(await screen.findByText('Connected')).toBeOnTheScreen();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen).toHavePathnameWithParams('/settings/calendar');
  });

  it('asks to connect from the web app on a phone and offers no connect button', async () => {
    const calendarApi = new CalendarApiFake({ state: 'notConnected' });

    await openSettings(createAppClientsFake({ calendarApi }), '/settings/calendar');

    expect(await screen.findByText('Connect Google Calendar from the web app.')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Connect Google Calendar' })).toBeNull();
  });

  it('asks to reconnect from the web app on a phone and offers no connect button', async () => {
    const calendarApi = new CalendarApiFake({ state: 'reconnectNeeded', daysAhead: 2 });

    await openSettings(createAppClientsFake({ calendarApi }), '/settings/calendar');

    expect(await screen.findByText('Reconnect needed')).toBeOnTheScreen();
    expect(screen.getByText('Connect Google Calendar from the web app.')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Connect' })).toBeNull();
  });

  it('offers Try again when the server does not answer, and then shows the connection', async () => {
    const calendarApi = new CalendarApiFake({ state: 'calendarsUnavailable', daysAhead: 2 });
    calendarApi.failsStatus = true;

    await openSettings(createAppClientsFake({ calendarApi }), '/settings/calendar');
    const user = userEvent.setup();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Your calendar connection could not be loaded.'
    );
    calendarApi.failsStatus = false;
    await user.press(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('Connected')).toBeOnTheScreen();
  });

  it('names the server settings to check when Google refuses the Google client', async () => {
    await withWebPlatform(async () => {
      const calendarApi = new CalendarApiFake({ state: 'clientRefused', daysAhead: 2 });

      await openSettings(createAppClientsFake({ calendarApi }), '/settings/calendar');

      expect(
        await screen.findByText(
          "Google does not accept this server's Google client ID or secret. " +
            'Check GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in the server settings.'
        )
      ).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Disconnect Google Calendar' })).toBeOnTheScreen();
      expect(screen.getByText('Not working')).toBeOnTheScreen();
      expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
      expect(screen.queryByRole('button', { name: 'Connect Google Calendar' })).toBeNull();
      expect(screen.queryByRole('button', { name: /Blocks calendar/ })).toBeNull();
    });
  });

  it('disconnects while Google refuses the Google client', async () => {
    await withWebPlatform(async () => {
      const calendarApi = new CalendarApiFake({ state: 'clientRefused', daysAhead: 2 });

      await openSettings(createAppClientsFake({ calendarApi }), '/settings/calendar');
      const user = userEvent.setup();
      await user.press(await screen.findByRole('button', { name: 'Disconnect Google Calendar' }));

      expect(await screen.findByText('Google Calendar is not connected.')).toBeOnTheScreen();
      expect(calendarApi.disconnectCount).toBe(1);
    });
  });
});
