import { act, screen, userEvent } from '@testing-library/react-native';

import { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { openSignedInScreens } from '../../_fixtures/authentication/app-routes';
import { createDeviceAppClients } from '../../_fixtures/device-data/device-app-clients';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import {
  cleaningId,
  createPlanClients,
  everyWeeks,
  planPath,
  toDueTask,
} from '../../_fixtures/task-view-plan/plan-page';
import { openTasks } from '../../_fixtures/task/task-routes';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { toTaskView } from '../../_fixtures/task-view/task-view';
import { chooseView } from '../../_fixtures/task-view/view-tools';

const dustId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('a plan without the server and over the end of a day', () => {
  it('shows the tasks offline, from the copy on the device', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const clock = { now: () => new Date('2026-12-23T15:00:00.000Z') };
    const due = { date: '2026-12-23', time: null, isOptional: false };
    const server = new DeviceServerFake({
      tasks: [{ ...toOneStepTask(dustId, 'Dust the shelves', 'ready'), due }],
      taskViews: [toTaskView(cleaningId, 'Cleaning')],
    });
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server, clock), '/tasks');
    await chooseView(user, 'Cleaning');
    await act(async () => server.connectionEvents.change(false));

    await user.press(screen.getByRole('button', { name: 'More' }));
    await user.press(screen.getByRole('menuitem', { name: 'Plan' }));

    expect(await screen.findByRole('link', { name: /^Dust the shelves/ })).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: 'Month' })).toBeChecked();
  });

  it('starts at the new day when the day starts while the plan is open', async () => {
    const clock = {
      moment: '2026-12-24T08:59:30.000Z',
      now(): Date {
        return new Date(this.moment);
      },
    };
    const { clients } = createPlanClients([
      toDueTask(['Dust the shelves', 10], '2026-12-23', everyWeeks(1, 'wednesday')),
    ]);
    await openTasks({ ...clients, clock }, planPath);
    expect(
      await screen.findByRole('heading', { name: 'Dec 23 2026 to Dec 29 2026' })
    ).toBeOnTheScreen();

    clock.moment = '2026-12-24T09:00:00.000Z';
    await act(() => jest.advanceTimersByTimeAsync(30_000));

    expect(screen.getByRole('heading', { name: 'Dec 24 2026 to Dec 30 2026' })).toBeOnTheScreen();
    expect(screen.getAllByRole('link', { name: 'Dust the shelves, 10 min' })).toHaveLength(2);
  });
});
