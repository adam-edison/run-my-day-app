import { screen, userEvent } from '@testing-library/react-native';

import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { DayAndTimeApiFake } from '../../_fakes/day-and-time/day-and-time-api.fake';
import { DeviceTimeZoneFake } from '../../_fakes/day-and-time/device-time-zone.fake';
import {
  createRoutineClients,
  openAddPicker,
  toRoutine,
} from '../../_fixtures/routine/routine-editor';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('a new task from the routine editor', () => {
  it('is due today in the fixed time zone, not in the device time zone, and repeats daily', async () => {
    const dayAndTimeApi = new DayAndTimeApiFake([
      {
        dayStartsAt: '00:00',
        timeZoneMode: 'fixed',
        timeZone: 'Pacific/Kiritimati',
        firstDayOfWeek: 'monday',
        effectiveFrom: '2026-12-01T00:00:00.000Z',
      },
    ]);
    const { clients, taskApi } = createRoutineClients(
      [toRoutine('morning', 'Morning routine', [])],
      [],
      {
        dayAndTimeApi,
        deviceTimeZone: new DeviceTimeZoneFake('Etc/GMT+11'),
        clock: new ClockClientFake(new Date('2026-12-18T06:00:00.000Z')),
      }
    );
    await openTasks(clients, '/routines/morning');
    const user = userEvent.setup();

    await user.type(await openAddPicker(user), 'Stretch', { submitEditing: true });
    await user.press(await screen.findByRole('link', { name: 'Stretch, 5 min' }));

    expect(await screen.findByRole('button', { name: 'Due, Today (Fri 18th)' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Repeat, Daily' })).toBeOnTheScreen();
    expect(taskApi.tasks.map(task => task.due)).toEqual([
      { date: '2026-12-18', time: null, isOptional: false },
    ]);
  });
});
