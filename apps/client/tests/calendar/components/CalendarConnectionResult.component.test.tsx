import { screen } from 'expo-router/testing-library';

import { CalendarApiFake } from '../../_fakes/calendar/calendar-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openSettings } from '../../_fixtures/day-and-time/settings-routes';

describe('calendar page after a connection that did not finish', () => {
  it('explains that the user did not allow access', async () => {
    const calendarApi = new CalendarApiFake({ state: 'notConnected' });

    await openSettings(createAppClientsFake({ calendarApi }), '/settings/calendar?calendar=denied');

    expect(
      await screen.findByText(
        'Google Calendar was not connected, because you did not allow access.'
      )
    ).toBeOnTheScreen();
    expect(screen.getByText('Google Calendar is not connected.')).toBeOnTheScreen();
    expect(screen).toHavePathnameWithParams('/settings/calendar');
  });

  it('explains that one permission was not allowed', async () => {
    const calendarApi = new CalendarApiFake({ state: 'notConnected' });

    await openSettings(
      createAppClientsFake({ calendarApi }),
      '/settings/calendar?calendar=permissionMissing'
    );

    expect(
      await screen.findByText(
        'Google Calendar was not connected, because a permission was not allowed. ' +
          'Connect again and allow Run My Day to see your calendars and their events.'
      )
    ).toBeOnTheScreen();
    expect(screen.getByText('Google Calendar is not connected.')).toBeOnTheScreen();
    expect(screen).toHavePathnameWithParams('/settings/calendar');
  });

  it('explains that Google did not finish the connection', async () => {
    const calendarApi = new CalendarApiFake({ state: 'notConnected' });

    await openSettings(createAppClientsFake({ calendarApi }), '/settings/calendar?calendar=failed');

    expect(
      await screen.findByText('Google did not finish the connection. Try again.')
    ).toBeOnTheScreen();
    expect(screen.getByText('Google Calendar is not connected.')).toBeOnTheScreen();
    expect(screen).toHavePathnameWithParams('/settings/calendar');
  });

  it('explains an attempt that took too long or that another account started', async () => {
    const calendarApi = new CalendarApiFake({ state: 'notConnected' });

    await openSettings(
      createAppClientsFake({ calendarApi }),
      '/settings/calendar?calendar=expired'
    );

    expect(
      await screen.findByText(
        'The connection took too long or was started from another account. ' +
          'Connect Google Calendar again.'
      )
    ).toBeOnTheScreen();
    expect(screen.getByText('Google Calendar is not connected.')).toBeOnTheScreen();
    expect(screen).toHavePathnameWithParams('/settings/calendar');
  });

  it('names the server settings to check when Google refused the Google client', async () => {
    const calendarApi = new CalendarApiFake({ state: 'notConnected' });

    await openSettings(
      createAppClientsFake({ calendarApi }),
      '/settings/calendar?calendar=clientRefused'
    );

    expect(
      await screen.findByText(
        "Google Calendar was not connected, because Google does not accept this server's Google " +
          'client ID or secret. Check GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in the ' +
          'server settings.'
      )
    ).toBeOnTheScreen();
    expect(screen.getByText('Google Calendar is not connected.')).toBeOnTheScreen();
    expect(screen).toHavePathnameWithParams('/settings/calendar');
  });

  it('names the server settings once when the earlier connection also stopped working', async () => {
    const calendarApi = new CalendarApiFake({ state: 'clientRefused', daysAhead: 2 });

    await openSettings(
      createAppClientsFake({ calendarApi }),
      '/settings/calendar?calendar=clientRefused'
    );

    expect(await screen.findByText('Not working')).toBeOnTheScreen();
    expect(screen.getAllByText(/Check GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET/)).toHaveLength(1);
  });
});
