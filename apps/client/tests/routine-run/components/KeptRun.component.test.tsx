import { act, screen, userEvent } from '@testing-library/react-native';
import { testRouter } from 'expo-router/testing-library';

import { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { watchAppState } from '../../_fixtures/app-state';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import { toRoutine } from '../../_fixtures/routine/routine-editor';
import {
  openSignedInApp,
  openSignedInRun,
  toMorningRoutine,
  toRunnableTask,
} from '../../_fixtures/routine-run/signed-in-run';
import {
  finishSteps,
  getCurrentStep,
  getTimeLeft,
  openRunRows,
  passSeconds,
} from '../../_fixtures/routine-run/timed-run';

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-12-16T12:00:00.000Z') });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('a run that the app keeps while it is closed', () => {
  it('goes on with Make bed after the app was closed, shows it in the run bar, and pauses it when another routine starts', async () => {
    const user = userEvent.setup();
    const sendAppState = watchAppState();
    const makeBed = toRunnableTask(1, 'Make bed');
    const read = toRunnableTask(2, 'Read');
    const evening = toRoutine('4d0c9e5a-2b3c-4d4e-9f5a-6b7c8d9e0f1a', 'Evening routine', [read]);
    const server = new DeviceServerFake({
      tasks: [makeBed, read],
      routines: [toMorningRoutine([makeBed]), evening],
    });
    const database = await openDeviceDatabase();
    await openSignedInRun(database, server);
    await passSeconds(50);

    await sendAppState('background');
    await screen.unmount();
    await openSignedInApp(database, server, '/tasks');

    const bar = await screen.findByRole('link', {
      name: /^Open the run of Morning routine, Make bed, /,
    });
    expect(bar).toHaveTextContent(/Make bed.*(4:10|4:09)/);

    await passSeconds(60);

    expect(bar).toHaveTextContent(/Make bed.*(3:10|3:09)/);

    await user.press(screen.getByRole('link', { name: 'Make bed' }));

    expect(await screen.findByLabelText('Edit task')).toBeOnTheScreen();

    await user.press(screen.getByRole('link', { name: /^Open the run of / }));

    expect(getCurrentStep().getByRole('heading', { name: 'Make bed' })).toBeOnTheScreen();
    expect(getTimeLeft()).toHaveTextContent(/^(3:10|3:09)$/);

    await testRouter.push('/routines');
    await user.press(await screen.findByRole('button', { name: 'Start Evening routine' }));

    expect(getCurrentStep().getByRole('heading', { name: 'Read' })).toBeOnTheScreen();
    expect(screen.getByRole('heading', { name: 'Evening routine' })).toBeOnTheScreen();
    expect(screen.getByLabelText('Paused Morning routine')).toBeOnTheScreen();
  });

  it('shows Make bed after 3 seconds when the server does not answer', async () => {
    const sendAppState = watchAppState();
    const makeBed = toRunnableTask(1, 'Make bed');
    const server = new DeviceServerFake({
      tasks: [makeBed],
      routines: [toMorningRoutine([makeBed])],
    });
    const database = await openDeviceDatabase();
    await openSignedInRun(database, server);
    await passSeconds(50);
    await sendAppState('background');
    await screen.unmount();
    jest.spyOn(server.apis.deviceCopyApi, 'readCopy').mockReturnValue(new Promise(() => undefined));

    await openSignedInApp(database, server, '/tasks');
    await passSeconds(3);

    expect(screen.getByRole('link', { name: /^Open the run of / })).toHaveTextContent(
      /Make bed.*4:0\d/
    );
  });

  it('stays paused with its time left while the app is closed for 20 minutes, and then goes on to Shower', async () => {
    const user = userEvent.setup();
    const sendAppState = watchAppState();
    const tasks = [toRunnableTask(1, 'Make bed'), toRunnableTask(2, 'Shower')];
    const server = new DeviceServerFake({ tasks, routines: [toMorningRoutine(tasks)] });
    const database = await openDeviceDatabase();
    await openSignedInRun(database, server);
    await passSeconds(90);
    await user.press(screen.getByRole('button', { name: 'Pause' }));
    const [timeLeft] = [getTimeLeft().props.children].flat();

    await sendAppState('background');
    await screen.unmount();
    await passSeconds(1200);
    await openSignedInRun(database, server);

    expect(screen.getByRole('button', { name: 'Resume' })).toBeOnTheScreen();
    expect(getTimeLeft()).toHaveTextContent(String(timeLeft));
    expect(getTimeLeft()).toHaveTextContent(/^3:(30|29)$/);

    await user.press(screen.getByRole('button', { name: 'Resume' }));
    await finishSteps(user, 1);

    expect(getCurrentStep().getByRole('heading', { name: 'Shower' })).toBeOnTheScreen();
  });

  it('goes on with Shower through a closed app, a task added to the routine on another device, and an expired session', async () => {
    const user = userEvent.setup();
    const sendAppState = watchAppState();
    const makeBed = toRunnableTask(1, 'Make bed');
    const shower = toRunnableTask(2, 'Shower');
    const getDressed = toRunnableTask(3, 'Get dressed');
    const stretch = toRunnableTask(4, 'Stretch');
    const morning = toMorningRoutine([makeBed, shower, getDressed]);
    const server = new DeviceServerFake({
      tasks: [makeBed, shower, getDressed, stretch],
      routines: [morning],
    });
    const database = await openDeviceDatabase();
    await openSignedInRun(database, server);
    await passSeconds(20);
    await finishSteps(user, 1);
    await passSeconds(1);

    await sendAppState('background');
    await screen.unmount();
    await passSeconds(60);
    await server.routineApi.saveRoutine(
      {
        id: morning.id,
        name: 'Morning routine',
        entries: [makeBed, shower, getDressed, stretch].map(task => ({ taskId: task.id })),
      },
      new AbortController().signal
    );
    await openSignedInRun(database, server);
    await passSeconds(1);

    expect(getCurrentStep().getByRole('heading', { name: 'Shower' })).toBeOnTheScreen();
    expect(getTimeLeft()).toHaveTextContent(/^3:5\d$/);

    await act(async () => server.session.publish('signed-out'));

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeOnTheScreen();

    await passSeconds(60);
    await act(async () => server.signIn());
    await screen.findByLabelText('Current step');

    expect(getCurrentStep().getByRole('heading', { name: 'Shower' })).toBeOnTheScreen();
    expect(getTimeLeft()).toHaveTextContent(/^2:5\d$/);

    await openRunRows(user, 'Next Get dressed');

    expect(screen.getByRole('heading', { name: 'Step 2 of 3' })).toBeOnTheScreen();
  });

  it('goes on counting the overtime of Get dressed while the app is closed, shows it in the run bar, and removes the bar when the run completes', async () => {
    const user = userEvent.setup();
    const sendAppState = watchAppState();
    const task = toRunnableTask(1, 'Get dressed');
    const getDressed = { ...task, steps: task.steps.map(step => ({ ...step, waitForDone: true })) };
    const server = new DeviceServerFake({
      tasks: [getDressed],
      routines: [toMorningRoutine([getDressed])],
    });
    const database = await openDeviceDatabase();
    await openSignedInRun(database, server);
    await passSeconds(360);

    expect(screen.getByRole('timer', { name: /overtime$/ })).toHaveTextContent(/^\+(1:00|0:59)$/);

    await sendAppState('background');
    await screen.unmount();
    await passSeconds(600);
    await openSignedInApp(database, server, '/tasks');
    const bar = await screen.findByRole('link', { name: /^Open the run of Morning routine, / });
    await passSeconds(1);

    expect(bar).toHaveTextContent(/Get dressed.*\+(11:0[0-2]|10:59)/);

    await user.press(bar);

    expect(screen.getByRole('timer', { name: /overtime$/ })).toHaveTextContent(
      /^\+(11:0[0-2]|10:59)$/
    );

    await finishSteps(user, 1);

    expect(await screen.findByText('Morning routine complete')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Back to routines' }));

    expect(await screen.findByRole('button', { name: 'Start Morning routine' })).toBeOnTheScreen();
    expect(screen.queryByRole('link', { name: /^Open the run of / })).not.toBeOnTheScreen();
  });
});
