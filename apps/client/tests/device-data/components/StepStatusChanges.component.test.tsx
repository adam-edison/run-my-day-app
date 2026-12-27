import { act, screen, userEvent } from '@testing-library/react-native';

import { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { openSignedInScreens } from '../../_fixtures/authentication/app-routes';
import { createDeviceAppClients } from '../../_fixtures/device-data/device-app-clients';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import { toCleanKitchen } from '../../_fixtures/task/clean-kitchen';
import { closeStep, openStep } from '../../_fixtures/task/step-list';

const id = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
const dishesId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('step statuses that change on the device', () => {
  it('completes a task with an open step offline, keeps that after a reload, and sends it once back online', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const task = toCleanKitchen({ id, dishes: 'done', counters: 'ready' });
    const server = new DeviceServerFake({ tasks: [task] });
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), `/tasks/${id}`);
    await screen.findByLabelText('Title');

    await act(async () => server.connectionEvents.change(false));
    await user.press(screen.getByRole('button', { name: 'Status, Ready' }));
    await user.press(screen.getByRole('menuitem', { name: 'Done' }));
    await user.press(screen.getByRole('button', { name: 'Complete task' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));
    await screen.unmount();
    await openSignedInScreens(createDeviceAppClients(database, server), `/tasks/${id}`);

    expect(await screen.findByRole('button', { name: 'Status, Done' })).toBeOnTheScreen();
    expect(screen.getByRole('checkbox', { name: 'Mark Counters done' })).toBeOnTheScreen();
    expect(server.taskApi.tasks[0]?.status).toBe('ready');

    await act(async () => server.connectionEvents.change(true));
    await act(() => jest.advanceTimersByTimeAsync(3000));

    expect(server.taskApi.tasks[0]).toMatchObject({
      status: 'done',
      steps: [
        { title: 'Dishes', status: 'done', timeSpentSeconds: 720 },
        { title: 'Counters', status: 'ready', timeSpentSeconds: null },
      ],
    });
  });

  it('sets a done step to Ready again with the same change ID when the first answer is lost', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const task = toCleanKitchen({ id, dishes: 'done', counters: 'ready' });
    const server = new DeviceServerFake({ tasks: [task] });
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), `/tasks/${id}`);

    server.loseNextAnswer('setStepReady');
    await openStep(user, 'Dishes');
    await user.press(await screen.findByRole('button', { name: 'Status, Done' }));
    await user.press(screen.getByRole('menuitem', { name: 'Ready' }));
    await act(() => jest.advanceTimersByTimeAsync(20_000));
    await closeStep(user);

    const [first, second, ...others] = server.taskApi.stepReadyRequests;
    expect(first).toEqual({ id, stepId: dishesId, changeId: expect.any(String) });
    expect(second).toEqual(first);
    expect(others).toEqual([]);
    expect(await screen.findByRole('checkbox', { name: 'Mark Dishes done' })).toBeOnTheScreen();
    expect(server.taskApi.tasks[0]?.steps[0]).toMatchObject({
      status: 'ready',
      timeSpentSeconds: null,
    });
  });

  it('says that the task was locked elsewhere when the server refuses to set a step to Ready', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const task = toCleanKitchen({ id, dishes: 'done', counters: 'ready' });
    const server = new DeviceServerFake({ tasks: [task] });
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), `/tasks/${id}`);

    server.refuse('setStepReady', 'taskLocked');
    await openStep(user, 'Dishes');
    await user.press(await screen.findByRole('button', { name: 'Status, Done' }));
    await user.press(screen.getByRole('menuitem', { name: 'Ready' }));
    await act(() => jest.advanceTimersByTimeAsync(3000));

    expect(
      await screen.findByText(/^This task was made Done, Canceled, or Archived elsewhere/)
    ).toBeOnTheScreen();
    expect(server.taskApi.tasks[0]?.steps[0]?.status).toBe('done');
  });
});
