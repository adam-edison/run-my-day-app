import { screen, waitFor } from 'expo-router/testing-library';

import { SessionFake } from '../../_fakes/authentication/session.fake';
import { DayAndTimeApiFake } from '../../_fakes/day-and-time/day-and-time-api.fake';
import { DeviceTimeZoneFake } from '../../_fakes/day-and-time/device-time-zone.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openProtectedApp } from '../../_fixtures/authentication/app-routes';

describe('default day and time settings', () => {
  it('saves 4:00, Monday, and the device time zone when the app opens signed in without settings', async () => {
    const dayAndTimeApi = new DayAndTimeApiFake();
    const deviceTimeZone = new DeviceTimeZoneFake('America/New_York');
    const session = new SessionFake('signed-in');

    await openProtectedApp(createAppClientsFake({ dayAndTimeApi, deviceTimeZone, session }));

    expect(await screen.findByText('Home screen')).toBeOnTheScreen();
    await waitFor(() =>
      expect(dayAndTimeApi.savedRequests).toEqual([
        {
          dayStartsAt: '04:00',
          timeZoneMode: 'automatic',
          timeZone: 'America/New_York',
          firstDayOfWeek: 'monday',
        },
      ])
    );
  });

  it('saves Africa/Abidjan when the device reports UTC', async () => {
    const dayAndTimeApi = new DayAndTimeApiFake();
    const deviceTimeZone = new DeviceTimeZoneFake('UTC');
    const session = new SessionFake('signed-in');

    await openProtectedApp(createAppClientsFake({ dayAndTimeApi, deviceTimeZone, session }));

    await waitFor(() =>
      expect(dayAndTimeApi.savedRequests.map(request => request.timeZone)).toEqual([
        'Africa/Abidjan',
      ])
    );
  });
});
