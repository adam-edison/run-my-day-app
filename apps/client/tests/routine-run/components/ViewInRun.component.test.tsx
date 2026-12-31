import { act, screen, userEvent, within } from '@testing-library/react-native';

import { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import { toRoutine } from '../../_fixtures/routine/routine-editor';
import {
  morningId,
  openSignedInRun,
  toRunnableTask,
} from '../../_fixtures/routine-run/signed-in-run';
import { finishSteps, getCurrentStep, passSeconds } from '../../_fixtures/routine-run/timed-run';
import { toConditionFilter, toSavedView } from '../../_fixtures/task-view/saved-view';

const choresId = '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c';

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-12-16T12:00:00.000Z') });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('a run of a routine with a task view', () => {
  it('plays the first 2 tasks of a view with a limit of 2 tasks, then the task after the view', async () => {
    const user = userEvent.setup();
    const chores = toSavedView(choresId, 'Chores', {
      filter: toConditionFilter({ property: 'priority', operator: 'isAnyOf', value: ['high'] }),
      limit: { unit: 'tasks', count: 2 },
    });
    const dust = { ...toRunnableTask(1, 'Dust'), priority: 'high' as const };
    const mop = { ...toRunnableTask(2, 'Mop'), priority: 'high' as const };
    const vacuum = { ...toRunnableTask(3, 'Vacuum'), priority: 'high' as const };
    const read = toRunnableTask(4, 'Read');
    const contents = [{ ...chores, tasks: [] }, read];
    const server = new DeviceServerFake({
      tasks: [dust, mop, vacuum, read],
      taskViews: [chores],
      routines: [toRoutine(morningId, 'Morning routine', contents)],
    });
    await openSignedInRun(await openDeviceDatabase(), server);

    expect(getCurrentStep().getByRole('heading', { name: 'Dust' })).toBeOnTheScreen();
    await finishSteps(user, 1);
    await passSeconds(1);
    expect(getCurrentStep().getByRole('heading', { name: 'Mop' })).toBeOnTheScreen();
    await finishSteps(user, 1);
    await passSeconds(1);
    expect(getCurrentStep().getByRole('heading', { name: 'Read' })).toBeOnTheScreen();
    await finishSteps(user, 1);
    await passSeconds(1);

    expect(screen.getByText('Morning routine complete')).toBeOnTheScreen();
    const statuses = server.taskApi.tasks.map(task => task.status);
    expect(statuses).toEqual(['done', 'done', 'ready', 'done']);
  });

  it('plays a task that joins the view from another device while the run is in the view', async () => {
    const user = userEvent.setup();
    const chores = toSavedView(choresId, 'Chores', {
      filter: toConditionFilter({ property: 'title', operator: 'contains', value: 'chore' }),
    });
    const dust = toRunnableTask(1, 'Dust chore');
    const mop = toRunnableTask(2, 'Mop');
    const server = new DeviceServerFake({
      tasks: [dust, mop],
      taskViews: [chores],
      routines: [toRoutine(morningId, 'Morning routine', [{ ...chores, tasks: [] }])],
    });
    await openSignedInRun(await openDeviceDatabase(), server);
    expect(getCurrentStep().getByRole('heading', { name: 'Dust chore' })).toBeOnTheScreen();

    await server.taskApi.saveTask({ id: mop.id, title: 'Mop chore', editEventId: null });
    await act(async () => server.changeStream.sendSignal({ type: 'changed', area: 'copy' }));
    await passSeconds(5);
    await finishSteps(user, 1);
    await passSeconds(1);

    expect(getCurrentStep().getByRole('heading', { name: 'Mop' })).toBeOnTheScreen();
    expect(screen.queryByText('Morning routine complete')).toBeNull();
  });

  it('stops Mop when the time of its view is up, says so, and lists it on the last page', async () => {
    const user = userEvent.setup();
    const chores = toSavedView(choresId, 'Chores', {
      filter: toConditionFilter({ property: 'priority', operator: 'isAnyOf', value: ['high'] }),
      limit: { unit: 'minutes', count: 1 },
    });
    const mop = { ...toRunnableTask(1, 'Mop'), priority: 'high' as const };
    const longMop = { ...mop, steps: mop.steps.map(step => ({ ...step, estimateSeconds: 900 })) };
    const read = toRunnableTask(2, 'Read');
    const contents = [{ ...chores, tasks: [] }, read];
    const server = new DeviceServerFake({
      tasks: [longMop, read],
      taskViews: [chores],
      routines: [toRoutine(morningId, 'Morning routine', contents)],
    });
    await openSignedInRun(await openDeviceDatabase(), server);

    expect(getCurrentStep().getByRole('heading', { name: 'Mop' })).toBeOnTheScreen();
    expect(screen.getByLabelText('Chores ends in 1 min, this needs 15 min')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Open the step' })).toBeOnTheScreen();
    await passSeconds(61);

    expect(getCurrentStep().getByRole('heading', { name: 'Read' })).toBeOnTheScreen();
    expect(screen.getByText('Stopped "Mop" after 1 min, 14 min left')).toBeOnTheScreen();
    await finishSteps(user, 1);
    await passSeconds(1);

    expect(screen.getByText('Morning routine complete')).toBeOnTheScreen();
    const unfinished = within(screen.getByLabelText('Not finished'));
    expect(unfinished.getByText('Mop')).toBeOnTheScreen();
    expect(unfinished.getByText('14 min left')).toBeOnTheScreen();
    const [savedMop] = server.taskApi.tasks;
    expect(savedMop?.steps[0]).toMatchObject({ status: 'interrupted', elapsedSeconds: 60 });
  });
});
