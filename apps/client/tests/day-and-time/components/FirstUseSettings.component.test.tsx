import { screen } from 'expo-router/testing-library';

import { DayAndTimeApiFake } from '../../_fakes/day-and-time/day-and-time-api.fake';
import { DeviceTimeZoneFake } from '../../_fakes/day-and-time/device-time-zone.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('day and time settings on first use', () => {
  it('saves 4:00, Monday, and the device time zone for a new user on the task list', async () => {
    const dayAndTimeApi = new DayAndTimeApiFake();
    const deviceTimeZone = new DeviceTimeZoneFake('America/New_York');
    await openTasks(createAppClientsFake({ dayAndTimeApi, deviceTimeZone }));

    expect(await screen.findByText('No tasks yet.')).toBeOnTheScreen();
    expect(dayAndTimeApi.savedRequests).toEqual([
      {
        dayStartsAt: '04:00',
        timeZoneMode: 'automatic',
        timeZone: 'America/New_York',
        firstDayOfWeek: 'monday',
      },
    ]);
  });

  it('shows the task list and saves nothing when the device time zone is UTC', async () => {
    const dayAndTimeApi = new DayAndTimeApiFake();
    const deviceTimeZone = new DeviceTimeZoneFake('UTC');
    await openTasks(createAppClientsFake({ dayAndTimeApi, deviceTimeZone }));

    expect(await screen.findByText('No tasks yet.')).toBeOnTheScreen();
    expect(dayAndTimeApi.savedRequests).toEqual([]);
  });
});
