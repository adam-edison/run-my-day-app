import { act, screen, userEvent, within } from '@testing-library/react-native';

import { RoutineApiFake } from '../../_fakes/routine/routine-api.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { TaskViewApiFake } from '../../_fakes/task-view/task-view-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { toRoutine } from '../../_fixtures/routine/routine-editor';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { openTasks } from '../../_fixtures/task/task-routes';
import { toSavedView } from '../../_fixtures/task-view/saved-view';
import { readTaskTitles } from '../../_fixtures/task-view/task-titles';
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
  it('shows only the first task with a limit of 1 task, saves the limit, and shows every task again without it', async () => {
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

    expect(readTaskTitles()).toEqual(['Dust']);
    expect(screen.getByRole('button', { name: 'View, Chores, 1 task' })).toBeOnTheScreen();
    expect(await taskViewApi.listTaskViews()).toMatchObject([
      { limit: { unit: 'tasks', count: 1 } },
    ]);

    await user.press(screen.getByRole('button', { name: '1 task' }));
    await user.press(screen.getByRole('radio', { name: 'No limit' }));
    await closeSheet(user);
    await act(() => jest.advanceTimersByTimeAsync(2000));

    expect(readTaskTitles()).toEqual(['Dust', 'Mop']);
    expect(await taskViewApi.listTaskViews()).toMatchObject([{ limit: null }]);
  });

  it('lists Dust of 5 minutes under "Won\'t fit" with a limit of 1 minute, and shows it after "Raise limit to 5 min"', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const taskApi = new TaskApiFake([toOneStepTask('dust', 'Dust', 'ready')]);
    const limit = { unit: 'minutes' as const, count: 1 };
    const taskViewApi = new TaskViewApiFake([toSavedView('chores', 'Chores', { limit })]);
    await openTasks(createAppClientsFake({ taskApi, taskViewApi }));

    await chooseView(user, 'Chores');

    expect(screen.queryByRole('link', { name: 'Dust' })).toBeNull();
    const tooLong = within(screen.getByLabelText("Won't fit"));
    expect(tooLong.getByRole('link', { name: "Dust, 5 min, won't fit" })).toBeOnTheScreen();
    expect(screen.queryByText('Fits')).toBeNull();

    await user.press(screen.getByRole('button', { name: 'Raise limit to 5 min' }));
    await act(() => jest.advanceTimersByTimeAsync(2000));

    expect(readTaskTitles()).toEqual(['Dust']);
    expect(screen.queryByLabelText("Won't fit")).toBeNull();
    expect(await taskViewApi.listTaskViews()).toMatchObject([
      { limit: { unit: 'minutes', count: 5 } },
    ]);
  });

  it('shows 3 of 5 steps that do not fit, and the other 2 after "2 more"', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const titles = ['Dust', 'Mop', 'Sweep', 'Vacuum', 'Wash'];
    const taskApi = new TaskApiFake(titles.map(title => toOneStepTask(title, title, 'ready')));
    const limit = { unit: 'minutes' as const, count: 1 };
    const taskViewApi = new TaskViewApiFake([toSavedView('chores', 'Chores', { limit })]);
    await openTasks(createAppClientsFake({ taskApi, taskViewApi }));
    await chooseView(user, 'Chores');
    const tooLong = within(screen.getByLabelText("Won't fit"));

    expect(tooLong.getAllByRole('link')).toHaveLength(3);
    await user.press(screen.getByRole('button', { name: '2 more' }));

    expect(tooLong.getAllByRole('link')).toHaveLength(5);
    expect(screen.queryByRole('button', { name: '2 more' })).toBeNull();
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

  it.each(['All tasks', 'Recently Added', 'Archived'])('offers no limit for %s', async name => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const taskApi = new TaskApiFake([toOneStepTask('dust', 'Dust', 'ready')]);
    await openTasks(createAppClientsFake({ taskApi }));
    await chooseView(user, name);
    await screen.findByRole('button', { name: new RegExp(`^View, ${name}, `) });

    await user.press(screen.getByRole('button', { name: 'More' }));

    expect(screen.getByRole('menuitem', { name: /^Sort/ })).toBeOnTheScreen();
    expect(screen.queryByRole('menuitem', { name: /^Limit/ })).toBeNull();
  });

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
        'This also removes the view from the routines "Morning routine" and "Evening routine".'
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
    expect(dialog.queryByText(/^This also removes/)).toBeNull();
  });
});
