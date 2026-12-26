import { act, screen, userEvent } from '@testing-library/react-native';

import { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import {
  openSignedInRun,
  toMorningRoutine,
  toRunnableTask,
} from '../../_fixtures/routine-run/signed-in-run';
import {
  finishSteps,
  getCurrentStep,
  getTimeLeft,
  passSeconds,
  pauseFor,
} from '../../_fixtures/routine-run/timed-run';

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-12-16T12:00:00.000Z') });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('a run while its changes are sent to the server', () => {
  it('names a step that the server refuses, and sends a step again that could not reach the server', async () => {
    const user = userEvent.setup();
    const tasks = [
      toRunnableTask(1, 'Make bed'),
      toRunnableTask(2, 'Shower'),
      toRunnableTask(3, 'Stretch'),
    ];
    const server = new DeviceServerFake({ tasks, routines: [toMorningRoutine(tasks)] });
    await openSignedInRun(await openDeviceDatabase(), server);
    server.refuse('markStepDone', 'taskLocked');
    await finishSteps(user, 1);
    await passSeconds(1);

    expect(getCurrentStep().getByRole('heading', { name: 'Shower' })).toBeOnTheScreen();
    expect(
      screen.getByText('“Make bed” was not saved, because its task is Done, Canceled, or Archived.')
    ).toBeOnTheScreen();

    server.accept('markStepDone');
    server.fail('markStepDone');
    await finishSteps(user, 1);
    await passSeconds(1);

    expect(getCurrentStep().getByRole('heading', { name: 'Stretch' })).toBeOnTheScreen();
    expect(screen.queryByText(/“Shower”/)).not.toBeOnTheScreen();
    expect(server.taskApi.tasks.map(task => task.status)).toEqual(['ready', 'ready', 'ready']);

    server.accept('markStepDone');
    await passSeconds(5);

    expect(server.taskApi.tasks.map(task => task.status)).toEqual(['ready', 'done', 'ready']);

    await finishSteps(user, 1);
    await passSeconds(1);

    expect(screen.getByText('Morning routine complete')).toBeOnTheScreen();
    expect(server.taskApi.tasks.map(task => task.status)).toEqual(['ready', 'done', 'done']);
  });

  it('records the start, the end, and each pause once when the first sends fail', async () => {
    const user = userEvent.setup();
    const shower = toRunnableTask(1, 'Shower');
    const server = new DeviceServerFake({
      tasks: [shower],
      routines: [toMorningRoutine([shower])],
    });
    server.fail('recordRunStart');
    server.fail('recordRunEnd');
    await openSignedInRun(await openDeviceDatabase(), server);
    await pauseFor(user, '20');
    await passSeconds(21);

    expect(screen.getByRole('button', { name: 'Pause' })).toBeOnTheScreen();

    await finishSteps(user, 1);
    await passSeconds(1);

    expect(screen.getByText('Morning routine complete')).toBeOnTheScreen();
    expect(server.runLogApi.starts).toEqual([]);

    server.accept('recordRunStart');
    await passSeconds(60);

    expect(server.runLogApi.starts).toMatchObject([{ routineName: 'Morning routine' }]);
    expect(server.runLogApi.ends).toEqual([]);

    server.accept('recordRunEnd');
    await passSeconds(60);

    expect(server.runLogApi.starts).toHaveLength(1);
    expect(server.runLogApi.ends).toMatchObject([
      {
        outcome: 'complete',
        stepRuns: [{ taskId: shower.id, outcome: 'done' }],
        pauseChanges: [
          { type: 'paused', taskId: shower.id, lengthSeconds: 20 },
          { type: 'resumed', taskId: shower.id },
        ],
      },
    ]);
  });

  it('resumes by itself offline, and continues the overtime where it stopped', async () => {
    const user = userEvent.setup();
    const pack = toRunnableTask(1, 'Pack gym bag');
    const steps = pack.steps.map(step => ({ ...step, estimateSeconds: 30, waitForDone: true }));
    const packWithWait = { ...pack, steps };
    const server = new DeviceServerFake({
      tasks: [packWithWait],
      routines: [toMorningRoutine([packWithWait])],
    });
    await openSignedInRun(await openDeviceDatabase(), server);
    await act(async () => server.connectionEvents.change(false));
    await passSeconds(165);

    await pauseFor(user, '100');

    const overtime = screen.getByRole('timer', { name: /overtime$/ });
    expect(getCurrentStep().getByText('Paused, resumes in 1:00')).toBeOnTheScreen();
    expect(overtime).toHaveTextContent(/^\+2:1[56]$/);

    await passSeconds(60);

    expect(screen.getByRole('button', { name: 'Pause' })).toBeOnTheScreen();
    expect(overtime).toHaveTextContent(/^\+2:1[56]$/);
    expect(screen.queryByRole('alert')).not.toBeOnTheScreen();

    await finishSteps(user, 1);

    expect(await screen.findByText('Morning routine complete')).toBeOnTheScreen();
    expect(server.taskApi.tasks.map(task => task.status)).toEqual(['ready']);

    await act(async () => server.connectionEvents.change(true));
    await passSeconds(5);

    expect(server.taskApi.tasks.map(task => task.status)).toEqual(['done']);
  });

  it('ends a timed pause during an expired session, and shows the run going after signing in again', async () => {
    const user = userEvent.setup();
    const shower = toRunnableTask(1, 'Shower');
    const server = new DeviceServerFake({
      tasks: [shower],
      routines: [toMorningRoutine([shower])],
    });
    await openSignedInRun(await openDeviceDatabase(), server);
    await pauseFor(user, '1000');

    await act(async () => server.session.publish('signed-out'));

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeOnTheScreen();
    expect(screen.queryByLabelText('Current step')).not.toBeOnTheScreen();

    await passSeconds(900);
    await act(async () => server.signIn());
    await screen.findByLabelText('Current step');

    expect(getCurrentStep().getByRole('heading', { name: 'Shower' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Pause' })).toBeOnTheScreen();
    expect(getTimeLeft()).toHaveTextContent(/^(5:00|4:59)$/);
  });
});
