import { act, screen, userEvent, within } from '@testing-library/react-native';
import { testRouter } from 'expo-router/testing-library';

import { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import {
  morningId,
  openSignedInApp,
  toMorningRoutine,
  toRunnableTask,
} from '../../_fixtures/routine-run/signed-in-run';
import { getCurrentStep, getTimeLeft, passSeconds } from '../../_fixtures/routine-run/timed-run';
import { toKitchenTask } from '../../_fixtures/task/kitchen-task';

const kitchenPath = '/tasks/2f6d8b1a-4c3e-4d5f-8a7b-9c0d1e2f3a4b';
const dishesPath = `${kitchenPath}/steps/3a7e9c2b-5d4f-4e6a-9b8c-0d1e2f3a4b5c`;

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-12-28T19:00:00.000Z') });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('running a step by hand', () => {
  it('runs Dishes, asks for no time spent, and goes back to the step with "Back to the task"', async () => {
    const user = userEvent.setup();
    const server = new DeviceServerFake({ tasks: [toKitchenTask()] });
    await openSignedInApp(await openDeviceDatabase(), server, dishesPath);

    await user.press(await screen.findByRole('button', { name: 'Start this step now' }));
    await screen.findByLabelText('Current step');

    expect(screen).toHavePathname(`${dishesPath}/run`);
    expect(screen.getAllByRole('heading', { name: 'Dishes' })).toHaveLength(2);
    expect(getCurrentStep().getByRole('heading', { name: 'Dishes' })).toBeOnTheScreen();

    await passSeconds(120);
    await user.press(screen.getByRole('button', { name: 'Done' }));

    expect(await screen.findByText('Dishes complete')).toBeOnTheScreen();
    expect(screen.queryByText('How long did it take?')).not.toBeOnTheScreen();

    await passSeconds(5);

    expect(server.taskApi.tasks[0]?.steps).toMatchObject([
      { status: 'done', timeSpentSeconds: 120 },
      { status: 'ready' },
    ]);

    await user.press(screen.getByRole('button', { name: 'Back to the task' }));

    expect(screen).toHavePathname(dishesPath);
    expect(await screen.findByRole('button', { name: 'Start this step now' })).toBeDisabled();
  });

  it('shows Open while the step runs, and Resume while it is paused', async () => {
    const user = userEvent.setup();
    const server = new DeviceServerFake({ tasks: [toKitchenTask()] });
    await openSignedInApp(await openDeviceDatabase(), server, dishesPath);

    await user.press(await screen.findByRole('button', { name: 'Start this step now' }));
    await user.press(await screen.findByRole('button', { name: 'Minimize step' }));
    await user.press(await screen.findByRole('button', { name: 'Open' }));
    await user.press(await screen.findByRole('button', { name: 'Pause' }));
    await user.press(screen.getByRole('button', { name: 'Minimize step' }));
    await user.press(await screen.findByRole('button', { name: 'Resume' }));

    expect(await screen.findByRole('button', { name: 'Pause' })).toBeOnTheScreen();
  });

  it('pauses Morning routine, and offers it again on the run screen of Dishes', async () => {
    const user = userEvent.setup();
    const shower = toRunnableTask(1, 'Shower');
    const server = new DeviceServerFake({
      tasks: [shower, toKitchenTask()],
      routines: [toMorningRoutine([shower])],
    });
    await openSignedInApp(await openDeviceDatabase(), server, `/routines/${morningId}`);
    await user.press(await screen.findByRole('button', { name: 'Start' }));
    await screen.findByLabelText('Current step');
    await testRouter.push(dishesPath);

    await user.press(await screen.findByRole('button', { name: 'Start this step now' }));
    const waiting = within(await screen.findByLabelText('Paused Morning routine'));

    expect(getCurrentStep().getByRole('heading', { name: 'Dishes' })).toBeOnTheScreen();

    await user.press(waiting.getByRole('button', { name: 'Resume Morning routine' }));

    expect(getCurrentStep().getByRole('heading', { name: 'Shower' })).toBeOnTheScreen();
    expect(screen.getByLabelText('Paused Dishes')).toBeOnTheScreen();
  });

  it('says that Dishes ended and is still open after you skip it', async () => {
    const user = userEvent.setup();
    const server = new DeviceServerFake({ tasks: [toKitchenTask()] });
    await openSignedInApp(await openDeviceDatabase(), server, dishesPath);
    await user.press(await screen.findByRole('button', { name: 'Start this step now' }));

    await user.press(await screen.findByRole('button', { name: 'Skip' }));

    expect(await screen.findByText('Dishes ended')).toBeOnTheScreen();
    expect(screen.getByText('You skipped this step, so it is still open.')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Back to the task' }));

    expect(await screen.findByRole('button', { name: 'Start this step now' })).toBeEnabled();
  });

  it('starts no second run when its last page is reloaded', async () => {
    const user = userEvent.setup();
    const server = new DeviceServerFake({ tasks: [toKitchenTask()] });
    const database = await openDeviceDatabase();
    await openSignedInApp(database, server, dishesPath);
    await user.press(await screen.findByRole('button', { name: 'Start this step now' }));
    await user.press(await screen.findByRole('button', { name: 'Done' }));
    await screen.findByText('Dishes complete');
    await passSeconds(5);

    await screen.unmount();
    await openSignedInApp(database, server, `${dishesPath}/run`);

    expect(await screen.findByText('Nothing is running')).toBeOnTheScreen();
    expect(screen.getByText('Start the step from its page.')).toBeOnTheScreen();
    expect(server.runLogApi.starts).toHaveLength(1);

    await user.press(screen.getByRole('button', { name: 'Back to the task' }));

    expect(screen).toHavePathname(dishesPath);
  });

  it('goes on with Dishes after its run page is reloaded', async () => {
    const user = userEvent.setup();
    const server = new DeviceServerFake({ tasks: [toKitchenTask()] });
    const database = await openDeviceDatabase();
    await openSignedInApp(database, server, dishesPath);
    await user.press(await screen.findByRole('button', { name: 'Start this step now' }));
    await screen.findByLabelText('Current step');
    await passSeconds(60);

    await screen.unmount();
    await openSignedInApp(database, server, `${dishesPath}/run`);

    expect(await screen.findByLabelText('Current step')).toBeOnTheScreen();
    expect(getTimeLeft()).toHaveTextContent(/^(4:0\d|3:5\d)$/);
  });

  it('says that the time was not saved when the task was deleted during the run', async () => {
    const user = userEvent.setup();
    const server = new DeviceServerFake({ tasks: [toKitchenTask()] });
    await openSignedInApp(await openDeviceDatabase(), server, dishesPath);
    await user.press(await screen.findByRole('button', { name: 'Start this step now' }));
    await screen.findByLabelText('Current step');

    server.refuse('markStepDone', 'notFound');
    await user.press(screen.getByRole('button', { name: 'Done' }));
    await passSeconds(2);

    expect(
      await screen.findByText('“Dishes” was not saved, because it or its task was deleted.')
    ).toBeOnTheScreen();
  });

  it('starts without a connection, shows Dishes done on its page, and sends the start and the end when it is back', async () => {
    const user = userEvent.setup();
    const server = new DeviceServerFake({ tasks: [toKitchenTask()] });
    await openSignedInApp(await openDeviceDatabase(), server, dishesPath);
    await screen.findByRole('button', { name: 'Start this step now' });
    await act(async () => server.connectionEvents.change(false));

    await user.press(screen.getByRole('button', { name: 'Start this step now' }));
    await screen.findByLabelText('Current step');
    await passSeconds(60);
    await user.press(screen.getByRole('button', { name: 'Done' }));
    await screen.findByText('Dishes complete');

    expect(server.runLogApi.starts).toEqual([]);

    await user.press(screen.getByRole('button', { name: 'Back to the task' }));

    expect(await screen.findByRole('button', { name: 'Status, Done' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Start this step now' })).toBeDisabled();

    await act(async () => server.connectionEvents.change(true));
    await passSeconds(5);

    const run = {
      taskId: '2f6d8b1a-4c3e-4d5f-8a7b-9c0d1e2f3a4b',
      stepId: '3a7e9c2b-5d4f-4e6a-9b8c-0d1e2f3a4b5c',
    };
    expect(server.runLogApi.starts).toMatchObject([run]);
    expect(server.runLogApi.ends).toMatchObject([
      { ...run, outcome: 'complete', stepRuns: [{ realSeconds: 60, outcome: 'done' }] },
    ]);
  });
});
