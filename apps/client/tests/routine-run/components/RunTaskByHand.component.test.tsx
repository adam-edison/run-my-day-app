import { screen, userEvent, within } from '@testing-library/react-native';

import { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import {
  morningId,
  openSignedInApp,
  toMorningRoutine,
} from '../../_fixtures/routine-run/signed-in-run';
import { getCurrentStep, passSeconds } from '../../_fixtures/routine-run/timed-run';
import { toKitchenTask } from '../../_fixtures/task/kitchen-task';

const kitchenPath = '/tasks/2f6d8b1a-4c3e-4d5f-8a7b-9c0d1e2f3a4b';
const dishesPath = `${kitchenPath}/steps/3a7e9c2b-5d4f-4e6a-9b8c-0d1e2f3a4b5c`;

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-12-28T19:00:00.000Z') });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('running a task by hand', () => {
  it('starts a new task that you just added on the Tasks page', async () => {
    const user = userEvent.setup();
    const server = new DeviceServerFake();
    await openSignedInApp(await openDeviceDatabase(), server, '/tasks');
    await user.press(await screen.findByRole('button', { name: 'Add' }));
    await user.type(await screen.findByLabelText('Task title'), 'Post office', {
      submitEditing: true,
    });
    await user.press(await screen.findByRole('link', { name: 'Post office' }));

    await user.press(await screen.findByRole('button', { name: 'Start' }));

    expect(await screen.findByLabelText('Current step')).toBeOnTheScreen();
    expect(screen.queryByText('No step in this task plays now.')).not.toBeOnTheScreen();
  });

  it('starts Clean kitchen at Dishes with Counters next, and opens it again from the running bar', async () => {
    const user = userEvent.setup();
    const server = new DeviceServerFake({ tasks: [toKitchenTask()] });
    await openSignedInApp(await openDeviceDatabase(), server, kitchenPath);

    await user.press(await screen.findByRole('button', { name: 'Start' }));
    await screen.findByLabelText('Current step');

    expect(screen).toHavePathname(`${kitchenPath}/run`);
    expect(screen.getByRole('heading', { name: 'Clean kitchen' })).toBeOnTheScreen();
    expect(getCurrentStep().getByRole('heading', { name: 'Dishes' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Next Counters' })).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Minimize task' }));

    expect(screen).toHavePathname(kitchenPath);
    expect(await screen.findByRole('button', { name: 'Open' })).toBeOnTheScreen();

    await user.press(
      screen.getByRole('link', { name: /^Open the run of Clean kitchen, Dishes, / })
    );

    expect(screen).toHavePathname(`${kitchenPath}/run`);
    expect(getCurrentStep().getByRole('heading', { name: 'Dishes' })).toBeOnTheScreen();
  });

  it('starts with the new name of the task after the name is saved', async () => {
    const user = userEvent.setup();
    const server = new DeviceServerFake({ tasks: [toKitchenTask()] });
    await openSignedInApp(await openDeviceDatabase(), server, kitchenPath);

    await user.type(await screen.findByDisplayValue('Clean kitchen'), ' today');
    await user.press(screen.getByRole('button', { name: 'Start' }));

    expect(screen.getByRole('button', { name: 'Start' })).toBeBusy();

    await passSeconds(2);

    expect(await screen.findByLabelText('Current step')).toBeOnTheScreen();
    expect(screen.getByRole('heading', { name: 'Clean kitchen today' })).toBeOnTheScreen();
  });

  it('goes back to the page of the task, which is Done, after its last step', async () => {
    const user = userEvent.setup();
    const server = new DeviceServerFake({ tasks: [toKitchenTask()] });
    await openSignedInApp(await openDeviceDatabase(), server, kitchenPath);

    await user.press(await screen.findByRole('button', { name: 'Start' }));
    await screen.findByLabelText('Current step');
    await passSeconds(60);
    await user.press(screen.getByRole('button', { name: 'Done' }));
    await screen.findByRole('heading', { name: 'Counters' });
    await passSeconds(60);
    await user.press(screen.getByRole('button', { name: 'Done' }));

    expect(await screen.findByText('Clean kitchen complete')).toBeOnTheScreen();

    await passSeconds(5);
    await user.press(screen.getByRole('button', { name: 'Back to the task' }));

    expect(screen).toHavePathname(kitchenPath);
    expect(await screen.findByText('Done, read-only')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Start' })).not.toBeOnTheScreen();
    expect(server.taskApi.tasks[0]?.status).toBe('done');
  });

  it('keeps the path through Morning routine after its run', async () => {
    const user = userEvent.setup();
    const task = toKitchenTask();
    const server = new DeviceServerFake({ tasks: [task], routines: [toMorningRoutine([task])] });
    const address = `${kitchenPath}?trail=${morningId}`;
    await openSignedInApp(await openDeviceDatabase(), server, address);
    await user.press(await screen.findByRole('button', { name: 'Start' }));
    await user.press(await screen.findByRole('button', { name: 'Skip' }));
    await user.press(await screen.findByRole('button', { name: 'Skip' }));

    await user.press(await screen.findByRole('button', { name: 'Back to the task' }));

    expect(screen).toHavePathname(kitchenPath);
    expect(await screen.findByRole('link', { name: /Morning routine/ })).toBeOnTheScreen();
  });

  it('lists Dishes and Counters on the page of steps, and returns to the run with Back', async () => {
    const user = userEvent.setup();
    const server = new DeviceServerFake({ tasks: [toKitchenTask()] });
    await openSignedInApp(await openDeviceDatabase(), server, kitchenPath);
    await user.press(await screen.findByRole('button', { name: 'Start' }));

    await user.press(await screen.findByRole('button', { name: 'Next Counters' }));

    expect(screen).toHavePathname(`${kitchenPath}/run/steps`);
    const list = within(await screen.findByLabelText('Steps in this run'));
    expect(list.getByText('Dishes')).toBeOnTheScreen();
    expect(list.getByText('Counters')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Back' }));

    expect(screen).toHavePathname(`${kitchenPath}/run`);
    expect(getCurrentStep().getByRole('heading', { name: 'Dishes' })).toBeOnTheScreen();
  });

  it('turns Start off after the server refuses the new name', async () => {
    const user = userEvent.setup();
    const server = new DeviceServerFake({ tasks: [toKitchenTask()] });
    await openSignedInApp(await openDeviceDatabase(), server, kitchenPath);

    server.refuse('saveTask', 'repeatedStep');
    await user.type(await screen.findByDisplayValue('Clean kitchen'), ' today');
    await passSeconds(3);

    expect(await screen.findByText('Not saved.')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Start' })).toBeDisabled();
  });

  it('turns Start off while the name of the task is empty', async () => {
    const user = userEvent.setup();
    const server = new DeviceServerFake({ tasks: [toKitchenTask()] });
    await openSignedInApp(await openDeviceDatabase(), server, kitchenPath);

    await user.clear(await screen.findByDisplayValue('Clean kitchen'));

    expect(screen.getByRole('button', { name: 'Start' })).toBeDisabled();
  });

  it.each(['done', 'canceled', 'archived'] as const)(
    'shows no Start on a task with the status %s, and turns it off on its step',
    async status => {
      const server = new DeviceServerFake({ tasks: [{ ...toKitchenTask(), status }] });
      const database = await openDeviceDatabase();
      await openSignedInApp(database, server, kitchenPath);

      expect(await screen.findByText(/, read-only$/)).toBeOnTheScreen();
      expect(screen.queryByRole('button', { name: 'Start' })).not.toBeOnTheScreen();

      await screen.unmount();
      await openSignedInApp(database, server, dishesPath);

      expect(await screen.findByRole('button', { name: 'Start this step now' })).toBeDisabled();
    }
  );
});
