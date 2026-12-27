import { act, userEvent } from '@testing-library/react-native';
import { screen, within } from 'expo-router/testing-library';

import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { chooseInEditorMenu } from '../../_fixtures/form/editor-menu';
import { toCleanKitchen } from '../../_fixtures/task/clean-kitchen';
import { closeStep, openStep } from '../../_fixtures/task/step-list';
import { openTasks } from '../../_fixtures/task/task-routes';

const dishesPage = '/tasks/a/steps/7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('the Status row on the page of a step', () => {
  it('lists Ready and Done, and marks Dishes done with the time that the question asks for', async () => {
    const taskApi = new TaskApiFake([toCleanKitchen({ dishes: 'ready', counters: 'ready' })]);
    await openTasks(createAppClientsFake({ taskApi }), dishesPage);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: 'Status, Ready' }));

    expect(screen.getAllByRole('menuitem')).toHaveLength(2);
    expect(screen.getByRole('menuitem', { name: 'Ready' })).toBeOnTheScreen();

    await user.press(screen.getByRole('menuitem', { name: 'Done' }));
    await user.press(screen.getByRole('button', { name: '1' }));
    await user.press(screen.getByRole('button', { name: '2' }));
    await user.press(screen.getByRole('button', { name: '0' }));
    await user.press(screen.getByRole('button', { name: '0' }));
    await user.press(screen.getByRole('button', { name: 'Mark done' }));

    expect(await screen.findByRole('button', { name: 'Status, Done' })).toBeOnTheScreen();
    expect(taskApi.tasks[0]).toMatchObject({
      status: 'ready',
      steps: [
        { title: 'Dishes', status: 'done', timeSpentSeconds: 720 },
        { title: 'Counters', status: 'ready' },
      ],
    });
  });

  it('leaves Dishes Ready when the question is canceled', async () => {
    const taskApi = new TaskApiFake([toCleanKitchen({ dishes: 'ready', counters: 'ready' })]);
    await openTasks(createAppClientsFake({ taskApi }), dishesPage);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: 'Status, Ready' }));
    await user.press(screen.getByRole('menuitem', { name: 'Done' }));
    await user.press(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByText('How long did it take?')).toBeNull();
    expect(screen.getByRole('button', { name: 'Status, Ready' })).toBeOnTheScreen();
    expect(taskApi.tasks[0]?.steps[0]).toMatchObject({ status: 'ready', timeSpentSeconds: null });
  });

  it('finishes one of 3 loops, and keeps the step Ready', async () => {
    const kitchen = toCleanKitchen({ dishes: 'ready', counters: 'ready' });
    const steps = kitchen.steps.map(step => ({ ...step, loopCount: 3 }));
    const taskApi = new TaskApiFake([{ ...kitchen, steps }]);
    await openTasks(createAppClientsFake({ taskApi }), dishesPage);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: 'Status, Ready' }));
    await user.press(screen.getByRole('menuitem', { name: 'Done' }));
    await user.press(screen.getByRole('button', { name: 'Mark done' }));
    await act(() => jest.advanceTimersByTimeAsync(0));

    expect(screen.getByRole('button', { name: 'Status, Ready' })).toBeOnTheScreen();
    expect(taskApi.tasks[0]?.steps[0]).toMatchObject({ status: 'ready', finishedLoops: 1 });
  });

  it('sets Dishes of a Done task to Ready, and the task undoes and redoes it', async () => {
    const task = toCleanKitchen({
      dishes: 'done',
      counters: 'ready',
      status: 'done',
      statusBeforeDone: 'started',
      completionCount: 1,
    });
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await openStep(user, 'Dishes');
    const stepPage = within(await screen.findByLabelText('Edit step'));
    await user.press(stepPage.getByRole('button', { name: 'Status, Done' }));
    await user.press(screen.getByRole('menuitem', { name: 'Ready' }));

    expect(await stepPage.findByRole('button', { name: 'Status, Ready' })).toBeOnTheScreen();

    await closeStep(user);

    expect(await screen.findByRole('button', { name: 'Status, Started' })).toBeOnTheScreen();
    expect(screen.getByRole('checkbox', { name: 'Mark Dishes done' })).toBeEnabled();

    await user.press(screen.getByRole('button', { name: 'Undo' }));

    expect(await screen.findByRole('button', { name: 'Status, Done' })).toBeOnTheScreen();
    expect(taskApi.tasks[0]).toMatchObject({
      status: 'done',
      steps: [{ status: 'done', timeSpentSeconds: 720 }, { status: 'ready' }],
    });

    await user.press(screen.getByRole('button', { name: 'Redo' }));

    expect(await screen.findByRole('button', { name: 'Status, Started' })).toBeOnTheScreen();
    expect(taskApi.tasks[0]?.steps[0]).toMatchObject({ status: 'ready', timeSpentSeconds: null });
  });

  it('completes a daily task from the page of its last open step, and shows the next due date after Back', async () => {
    const task = toCleanKitchen({
      dishes: 'ready',
      counters: 'done',
      due: { date: '2026-12-13', time: null, isOptional: false },
      repeat: {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ends: { type: 'never' },
      },
    });
    const taskApi = new TaskApiFake([task], '2026-12-13T15:00:00.000Z');
    const clock = new ClockClientFake(new Date('2026-12-13T15:00:00.000Z'));
    await openTasks(createAppClientsFake({ taskApi, clock }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await openStep(user, 'Dishes');
    const stepPage = within(await screen.findByLabelText('Edit step'));
    await user.press(stepPage.getByRole('button', { name: 'Status, Ready' }));
    await user.press(screen.getByRole('menuitem', { name: 'Done' }));
    await user.press(screen.getByRole('button', { name: 'Mark done' }));
    await act(() => jest.advanceTimersByTimeAsync(0));

    expect(stepPage.getByRole('button', { name: 'Status, Ready' })).toBeOnTheScreen();

    await closeStep(user);

    expect(await screen.findByText('Completed. Next due Tomorrow (Mon 14th).')).toBeOnTheScreen();
    expect(taskApi.tasks[0]).toMatchObject({
      status: 'ready',
      due: { date: '2026-12-14' },
      steps: [{ status: 'ready' }, { status: 'ready' }],
    });
  });

  it('keeps the open step of a Done task open when the task is archived and that is undone', async () => {
    const task = toCleanKitchen({
      dishes: 'done',
      counters: 'ready',
      status: 'done',
      statusBeforeDone: 'ready',
    });
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await chooseInEditorMenu(user, 'Archive task');
    await user.press(screen.getByRole('button', { name: 'Archive' }));
    await screen.findByRole('button', { name: 'Status, Archived' });
    await user.press(screen.getByRole('button', { name: 'Undo' }));

    expect(await screen.findByRole('button', { name: 'Status, Done' })).toBeOnTheScreen();
    expect(screen.getByRole('checkbox', { name: 'Dishes done' })).toBeOnTheScreen();
    expect(screen.getByRole('checkbox', { name: 'Mark Counters done' })).toBeOnTheScreen();
    expect(taskApi.tasks[0]).toMatchObject({ status: 'done', statusBeforeDone: 'ready' });
  });

  it('opens a page for the done step of a Done task, and none for its open step', async () => {
    const task = toCleanKitchen({ dishes: 'done', counters: 'ready', status: 'done' });
    await openTasks(createAppClientsFake({ taskApi: new TaskApiFake([task]) }), '/tasks/a');

    expect(await screen.findByRole('button', { name: 'Settings of Dishes' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Settings of Counters' })).toBeNull();
  });

  it.each(['canceled', 'archived'] as const)(
    'shows the status of Dishes as text while its task is %s',
    async status => {
      const task = toCleanKitchen({ dishes: 'done', counters: 'ready', status });
      await openTasks(createAppClientsFake({ taskApi: new TaskApiFake([task]) }), dishesPage);

      expect(await screen.findByLabelText('Status, Done')).toBeOnTheScreen();
      expect(screen.queryByRole('button', { name: 'Status, Done' })).toBeNull();
    }
  );

  it('says why the server refused Ready, and keeps Dishes done', async () => {
    const taskApi = new TaskApiFake([toCleanKitchen({ dishes: 'done', counters: 'ready' })]);
    jest
      .spyOn(taskApi, 'setStepReady')
      .mockResolvedValue({ type: 'rejected', rejection: 'taskLocked' });
    await openTasks(createAppClientsFake({ taskApi }), dishesPage);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: 'Status, Done' }));
    await user.press(screen.getByRole('menuitem', { name: 'Ready' }));

    expect(
      await screen.findByText(/^This task was made Done, Canceled, or Archived elsewhere/)
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Status, Done' })).toBeOnTheScreen();
  });
});
