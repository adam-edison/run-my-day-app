import { act, screen, userEvent, within } from '@testing-library/react-native';

import { RoutineApiFake } from '../../_fakes/routine/routine-api.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { TaskViewApiFake } from '../../_fakes/task-view/task-view-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { toRoutine } from '../../_fixtures/routine/routine-editor';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { openTasks } from '../../_fixtures/task/task-routes';
import { toSavedView } from '../../_fixtures/task-view/saved-view';
import { readLimitHeadings, readTaskTitles } from '../../_fixtures/task-view/task-titles';
import {
  chooseView,
  closeSheet,
  openLimit,
  openViewMenu,
} from '../../_fixtures/task-view/view-tools';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('the limit of a task view', () => {
  it('shows Dust within a limit of 1 task and Mop after it, saves the limit, and shows no parts without it', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const taskApi = new TaskApiFake([
      toOneStepTask('mop', 'Mop', 'ready'),
      toOneStepTask('dust', 'Dust', 'ready'),
    ]);
    const taskViewApi = new TaskViewApiFake([toSavedView('chores', 'Chores')]);
    await openTasks(createAppClientsFake({ taskApi, taskViewApi }));
    await chooseView(user, 'Chores');

    await user.press(within(await openLimit(user)).getByRole('radio', { name: 'Tasks' }));
    await closeSheet(user);
    await act(() => jest.advanceTimersByTimeAsync(2000));

    expect(readTaskTitles()).toEqual(['Dust', 'Mop']);
    expect(readLimitHeadings()).toEqual(['Within the limit', 'After the limit']);
    expect(screen.getByText('1 of 1 task')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'View, Chores, 1 task' })).toBeOnTheScreen();
    expect(await taskViewApi.listTaskViews()).toMatchObject([
      { limit: { unit: 'tasks', count: 1 } },
    ]);

    await user.press(screen.getByRole('button', { name: '1 task' }));
    await user.press(screen.getByRole('radio', { name: 'No limit' }));
    await closeSheet(user);
    await act(() => jest.advanceTimersByTimeAsync(2000));

    expect(readTaskTitles()).toEqual(['Dust', 'Mop']);
    expect(readLimitHeadings()).toEqual([]);
    expect(await taskViewApi.listTaskViews()).toMatchObject([{ limit: null }]);
  });

  it('lists Dust of 5 minutes only under "Longer than the limit" of 1 minute, until "Raise limit to 5 min"', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const taskApi = new TaskApiFake([toOneStepTask('dust', 'Dust', 'ready')]);
    const limit = { unit: 'minutes' as const, count: 1 };
    const taskViewApi = new TaskViewApiFake([toSavedView('chores', 'Chores', { limit })]);
    await openTasks(createAppClientsFake({ taskApi, taskViewApi }));

    await chooseView(user, 'Chores');

    expect(readLimitHeadings()).toEqual(['Longer than the limit']);
    expect(readTaskTitles()).toEqual(['Dust']);

    await user.press(screen.getByRole('button', { name: 'Raise limit to 5 min' }));
    await act(() => jest.advanceTimersByTimeAsync(2000));

    expect(readLimitHeadings()).toEqual(['Within the limit']);
    expect(readTaskTitles()).toEqual(['Dust']);
    expect(screen.getByText('5 of 5 min')).toBeOnTheScreen();
    expect(await taskViewApi.listTaskViews()).toMatchObject([
      { limit: { unit: 'minutes', count: 5 } },
    ]);
  });

  it('shows the step "Wipe the shelves" of 5 minutes below Dust, and links it to the page of the step', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const dust = toOneStepTask('dust', 'Dust', 'ready');
    const steps = dust.steps.map(step => ({ ...step, title: 'Wipe the shelves' }));
    const taskApi = new TaskApiFake([{ ...dust, steps }]);
    const limit = { unit: 'minutes' as const, count: 1 };
    const taskViewApi = new TaskViewApiFake([toSavedView('chores', 'Chores', { limit })]);
    await openTasks(createAppClientsFake({ taskApi, taskViewApi }));

    await chooseView(user, 'Chores');

    expect(readTaskTitles()).toEqual(['Dust', 'Wipe the shelves']);
    expect(
      screen.getByRole('link', {
        name: 'Wipe the shelves, step of Dust, 5 min, longer than the limit',
      })
    ).toBeOnTheScreen();
  });

  it('shows Mop under "Not due yet" when no task of the view is due today', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const taskApi = new TaskApiFake([
      {
        ...toOneStepTask('mop', 'Mop', 'ready'),
        due: { date: '2999-02-05', time: null, isOptional: false },
      },
    ]);
    const limit = { unit: 'tasks' as const, count: 1 };
    const taskViewApi = new TaskViewApiFake([toSavedView('chores', 'Chores', { limit })]);
    await openTasks(createAppClientsFake({ taskApi, taskViewApi }));

    await chooseView(user, 'Chores');

    expect(readLimitHeadings()).toEqual(['Not due yet']);
    expect(readTaskTitles()).toEqual(['Mop']);
  });

  it('shows the due date and the minutes of Mop, which is after the limit of 5 minutes', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const taskApi = new TaskApiFake([
      {
        ...toOneStepTask('mop', 'Mop', 'ready'),
        due: { date: '2020-02-05', time: null, isOptional: false },
      },
      toOneStepTask('dust', 'Dust', 'ready'),
    ]);
    const limit = { unit: 'minutes' as const, count: 5 };
    const taskViewApi = new TaskViewApiFake([toSavedView('chores', 'Chores', { limit })]);
    await openTasks(createAppClientsFake({ taskApi, taskViewApi }));

    await chooseView(user, 'Chores');

    expect(readLimitHeadings()).toEqual(['Within the limit', 'After the limit']);
    expect(screen.getByText('5 of 5 min')).toBeOnTheScreen();
    expect(screen.getByRole('link', { name: 'Dust, 5 min' })).toBeOnTheScreen();
    const mop = screen.getByRole('link', { name: 'Mop, Feb 5 2020, overdue, 5 min' });
    expect(within(mop).getByText('Feb 5 2020')).toBeOnTheScreen();
    expect(within(mop).getByText('5 min')).toBeOnTheScreen();
  });

  it('refuses an empty number with a message, keeps the last good limit, and saves the next number', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const taskApi = new TaskApiFake([toOneStepTask('dust', 'Dust', 'ready')]);
    const limit = { unit: 'minutes' as const, count: 45 };
    const taskViewApi = new TaskViewApiFake([toSavedView('chores', 'Chores', { limit })]);
    await openTasks(createAppClientsFake({ taskApi, taskViewApi }));
    await chooseView(user, 'Chores');

    await openLimit(user);
    const field = screen.getByDisplayValue('45');
    await user.clear(field);

    expect(screen.getByText('Use a number from 1 to 9999.')).toBeOnTheScreen();

    await act(() => jest.advanceTimersByTimeAsync(2000));

    expect(await taskViewApi.listTaskViews()).toMatchObject([
      { limit: { unit: 'minutes', count: 45 } },
    ]);

    await user.type(field, '30');
    await act(() => jest.advanceTimersByTimeAsync(2000));

    expect(screen.queryByText('Use a number from 1 to 9999.')).toBeNull();
    expect(await taskViewApi.listTaskViews()).toMatchObject([
      { limit: { unit: 'minutes', count: 30 } },
    ]);
  });

  it.each(['All tasks', 'Recently Added', 'Skipped', 'Archived'])(
    'offers no limit for %s',
    async name => {
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      const taskApi = new TaskApiFake([toOneStepTask('dust', 'Dust', 'ready')]);
      await openTasks(createAppClientsFake({ taskApi }));
      await chooseView(user, name);
      await screen.findByRole('button', { name: new RegExp(`^View, ${name}, `) });

      await user.press(screen.getByRole('button', { name: 'More' }));

      expect(screen.getByRole('menuitem', { name: /^Sort/ })).toBeOnTheScreen();
      expect(screen.queryByRole('menuitem', { name: /^Limit/ })).toBeNull();
    }
  );

  it('names the routines that have the view before it is deleted', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const taskApi = new TaskApiFake([toOneStepTask('dust', 'Dust', 'ready')]);
    const chores = toSavedView('chores', 'Chores');
    const held = { ...chores, tasks: [] };
    const routines = [
      toRoutine('morning', 'Morning routine', [held]),
      toRoutine('evening', 'Evening routine', [held]),
      toRoutine('sunday', 'Sunday reset', []),
    ];
    const routineApi = new RoutineApiFake(routines, taskApi, [held]);
    const taskViewApi = new TaskViewApiFake([chores]);
    await openTasks(createAppClientsFake({ taskApi, routineApi, taskViewApi }));

    await openViewMenu(user, 'Chores');
    await user.press(screen.getByRole('menuitem', { name: 'Delete' }));

    const dialog = within(await screen.findByLabelText('Delete this view?'));
    expect(
      await dialog.findByText(
        'This also takes the view out of the routines Morning routine and Evening routine.'
      )
    ).toBeOnTheScreen();
  });

  it('names no routine before it deletes a view that no routine has', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const taskApi = new TaskApiFake([toOneStepTask('dust', 'Dust', 'ready')]);
    const chores = toSavedView('chores', 'Chores');
    const routines = [toRoutine('morning', 'Morning routine', [])];
    const routineApi = new RoutineApiFake(routines, taskApi, [{ ...chores, tasks: [] }]);
    const taskViewApi = new TaskViewApiFake([chores]);
    await openTasks(createAppClientsFake({ taskApi, routineApi, taskViewApi }));

    await openViewMenu(user, 'Chores');
    await user.press(screen.getByRole('menuitem', { name: 'Delete' }));
    const dialog = within(await screen.findByLabelText('Delete this view?'));
    await act(() => jest.advanceTimersByTimeAsync(2000));

    expect(dialog.getByRole('button', { name: 'Delete' })).toBeEnabled();
    expect(dialog.queryByText(/^This also takes the view out/)).toBeNull();
  });
});
