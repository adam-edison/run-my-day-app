import { act, screen, userEvent } from '@testing-library/react-native';

import { BlockApiFake } from '../../_fakes/block/block-api.fake';
import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { DeviceDataFake } from '../../_fakes/device-data/device-data.fake';
import { RunLogApiFake } from '../../_fakes/routine-run/run-log-api.fake';
import { DeletedStepTaskApiFake } from '../../_fakes/task/deleted-step-task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { toBlock } from '../../_fixtures/block/block-pages';
import { readHighlightedRows } from '../../_fixtures/highlighted-rows';
import { pressArea } from '../../_fixtures/press-area';
import { openTimedRun, toRunTask } from '../../_fixtures/routine-run/timed-run';
import { createRoutineClients, toRoutine, toTask } from '../../_fixtures/routine/routine-editor';
import { addTask } from '../../_fixtures/task/added-task';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('coming back to Plan after Music', () => {
  it('forgets what Undo could reverse on the page of a task', async () => {
    const task = toTask('a', 'Workout', [5]);
    const steps = task.steps.map(step => ({ ...step, id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f' }));
    const { clients } = createRoutineClients([], [{ ...task, steps }]);
    await openTasks(clients, '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.type(await screen.findByDisplayValue('Workout'), ' at home');
    await act(() => jest.advanceTimersByTimeAsync(5000));
    expect(screen.getByRole('button', { name: 'Undo' })).toBeEnabled();

    await pressArea('Music', user);
    await pressArea('Plan', user);

    expect(await screen.findByDisplayValue('Workout at home')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled();
  });

  it('forgets what Undo could reverse on the page of a routine', async () => {
    const { clients } = createRoutineClients([toRoutine('r', 'Morning', [])], []);
    await openTasks(clients, '/routines/r');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.type(await screen.findByDisplayValue('Morning'), ' reset');
    await act(() => jest.advanceTimersByTimeAsync(5000));
    expect(screen.getByRole('button', { name: 'Undo' })).toBeEnabled();

    await pressArea('Music', user);
    await pressArea('Plan', user);

    expect(await screen.findByDisplayValue('Morning reset')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled();
  });

  it('forgets what Undo could reverse on the page of a block', async () => {
    const blockApi = new BlockApiFake([toBlock('Chores', { id: 'chores' })]);
    const { clients } = createRoutineClients([], [], { blockApi });
    await openTasks(clients, '/blocks/chores');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.type(await screen.findByDisplayValue('Chores'), ' today');
    await act(() => jest.advanceTimersByTimeAsync(5000));
    expect(screen.getByRole('button', { name: 'Undo' })).toBeEnabled();

    await pressArea('Music', user);
    await pressArea('Plan', user);

    expect(await screen.findByDisplayValue('Chores today')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled();
  });

  it('forgets what Undo could reverse on the Tasks page', async () => {
    const due = { date: '2026-12-16', time: null, isOptional: false };
    const task = { ...toTask('a', 'Workout', [5]), due };
    const clock = new ClockClientFake(new Date('2026-12-16T15:00:00.000Z'));
    const { clients, taskApi } = createRoutineClients([], [task], { clock });
    await openTasks(clients, '/tasks');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.longPress(await screen.findByRole('link', { name: 'Workout, Today' }), {
      duration: 600,
    });
    await user.press(screen.getByRole('menuitem', { name: 'Tomorrow' }));
    await screen.findByRole('link', { name: 'Workout, Tomorrow' });
    expect(screen.getByRole('button', { name: 'Undo' })).toBeEnabled();

    await pressArea('Music', user);
    await pressArea('Plan', user);

    expect(screen.queryByRole('button', { name: 'Undo', disabled: false })).toBeNull();
    expect(taskApi.tasks[0]).toMatchObject({ due: { date: '2026-12-17' } });
  });

  it('shows that the step is gone when another device deleted it', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const taskApi = new DeletedStepTaskApiFake([toTask('a', 'Workout', [5, 10])]);
    const deviceData = new DeviceDataFake();
    const clients = { ...createAppClientsFake({ taskApi }), deviceData };
    await openTasks(clients, '/tasks/a/steps/a-step-1');
    await screen.findByDisplayValue('Step 2');
    await pressArea('Music', user);
    taskApi.deleteStepOnOtherDevice('a-step-1');
    await act(async () => deviceData.notify('copyReplaced'));

    await pressArea('Plan', user);

    expect(await screen.findByText('This step is no longer in the task.')).toBeOnTheScreen();
  });

  it('shows Routines and not the page of the running routine, and starts no new run', async () => {
    const stretch = toRunTask('Stretch', [{ title: 'Stretch', estimateSeconds: 600 }]);
    const runLogApi = new RunLogApiFake();
    await openTimedRun([toRoutine('gym', 'Gym routine', [stretch])], [stretch], runLogApi);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(screen.getByRole('button', { name: 'Minimize routine' }));
    await user.press(screen.getByRole('link', { name: /^Open the run of Gym routine/ }));
    expect(screen).toHavePathname('/routines/gym/run');

    await pressArea('Music', user);
    await pressArea('Plan', user);

    expect(screen).toHavePathname('/routines');
    expect(
      screen.getByRole('link', { name: /^Open the run of Gym routine, Stretch/ })
    ).toBeOnTheScreen();
  });

  it('shows Tasks with the new task that you added from Music', async () => {
    const { clients } = createRoutineClients([], [toTask('a', 'Workout', [5])]);
    await openTasks(clients, '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await pressArea('Music', user);

    await addTask(user, 'Pay rent');
    expect(screen).toHavePathname('/tasks');
    expect(readHighlightedRows('Tasks')).toEqual(['Pay rent']);

    await pressArea('Music', user);
    await pressArea('Plan', user);
    expect(screen).toHavePathname('/tasks');
  });
});
