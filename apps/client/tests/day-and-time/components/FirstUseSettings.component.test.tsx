import { screen } from 'expo-router/testing-library';

import { DayAndTimeApiFake } from '../../_fakes/day-and-time/day-and-time-api.fake';
import { DeviceTimeZoneFake } from '../../_fakes/day-and-time/device-time-zone.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { submitNewAccount } from '../../_fixtures/authentication/create-account-form';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('day and time settings of a new account', () => {
  it('saves 4:00, Monday, and the device time zone when the account is created', async () => {
    const dayAndTimeApi = new DayAndTimeApiFake();
    const deviceTimeZone = new DeviceTimeZoneFake('America/New_York');

    await submitNewAccount(createAppClientsFake({ dayAndTimeApi, deviceTimeZone }), {
      name: 'Ada',
      email: 'ada@example.com',
      password: 'a-long-test-password',
    });

    expect(await screen.findByText('Home screen')).toBeOnTheScreen();
    expect(dayAndTimeApi.savedRequests).toEqual([
      {
        dayStartsAt: '04:00',
        timeZoneMode: 'automatic',
        timeZone: 'America/New_York',
        firstDayOfWeek: 'monday',
      },
    ]);
  });

  it('shows the task list and saves nothing when the list loads with no settings saved', async () => {
    const dayAndTimeApi = new DayAndTimeApiFake();
    const deviceTimeZone = new DeviceTimeZoneFake('America/New_York');

    await openTasks(createAppClientsFake({ dayAndTimeApi, deviceTimeZone }));

    expect(await screen.findByText('No tasks yet.')).toBeOnTheScreen();
    expect(dayAndTimeApi.savedRequests).toEqual([]);
  });
});
