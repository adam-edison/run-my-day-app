import { act, screen, userEvent, within } from '@testing-library/react-native';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { TaskViewApiFake } from '../../_fakes/task-view/task-view-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { openTasks } from '../../_fixtures/task/task-routes';
import { toTaskView } from '../../_fixtures/task-view/task-view';
import {
  chooseView,
  closeSheet,
  openSorts,
  openViewMenu,
  openViews,
  readViewRows,
} from '../../_fixtures/task-view/view-tools';

const errandsId = '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c';
const readingId = '1c7b6d2f-3e4a-4f6b-9c8d-0e1f2a3b4c5d';
const choresId = '2d8c7e3a-4f5b-4a7c-8d9e-1f2a3b4c5d6e';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('the open task view when views are renamed and deleted', () => {
  it('renames another view with Enter, and gives the open "Errands" the same name as "Chores"', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const taskApi = new TaskApiFake([toOneStepTask('a', 'Buy milk', 'ready')]);
    const taskViewApi = new TaskViewApiFake([
      toTaskView(errandsId, 'Errands'),
      toTaskView(readingId, 'Reading'),
      toTaskView(choresId, 'Chores'),
    ]);
    await openTasks(createAppClientsFake({ taskApi, taskViewApi }));

    expect(await readViewRows(user)).toEqual([
      'All tasks1',
      'Recently Added0',
      'Skipped0',
      'Archived0',
      'Errands1',
      'Reading1',
      'Chores1',
    ]);

    await user.press(screen.getByRole('button', { name: 'Errands' }));
    await openViewMenu(user, 'Reading');

    expect(screen.getAllByRole('menuitem').map(item => item.props.accessibilityLabel)).toEqual([
      'Rename',
      'Delete',
    ]);

    await user.press(screen.getByRole('menuitem', { name: 'Rename' }));
    const name = within(await screen.findByLabelText('Rename view')).getByLabelText('Name');

    expect(name).toHaveDisplayValue('Reading');

    await user.clear(name);
    await user.type(name, 'Books to read', { submitEditing: true });
    await act(() => jest.advanceTimersByTimeAsync(0));

    expect(screen.queryByLabelText('Rename view')).not.toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'View, Errands, 1 task' })).toBeOnTheScreen();

    await openViewMenu(user, 'Errands');
    await user.press(screen.getByRole('menuitem', { name: 'Rename' }));
    const dialog = within(await screen.findByLabelText('Rename view'));
    await user.clear(dialog.getByLabelText('Name'));
    await user.type(dialog.getByLabelText('Name'), 'Chores');
    await user.press(dialog.getByRole('button', { name: 'Save' }));
    await act(() => jest.advanceTimersByTimeAsync(0));

    expect(screen.getByRole('button', { name: 'View, Chores, 1 task' })).toBeOnTheScreen();
    expect(await readViewRows(user)).toEqual([
      'All tasks1',
      'Recently Added0',
      'Skipped0',
      'Archived0',
      'Chores1',
      'Books to read1',
      'Chores1',
    ]);
    expect(await taskViewApi.listTaskViews()).toMatchObject([
      { id: errandsId, name: 'Chores' },
      { id: readingId, name: 'Books to read' },
      { id: choresId, name: 'Chores' },
    ]);
  });

  it('forgets a typed name when the rename window closes, and stays open when another view is deleted', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const taskApi = new TaskApiFake([toOneStepTask('a', 'Buy milk', 'ready')]);
    const taskViewApi = new TaskViewApiFake([
      toTaskView(errandsId, 'Errands'),
      toTaskView(readingId, 'Reading'),
    ]);
    await openTasks(createAppClientsFake({ taskApi, taskViewApi }));
    await chooseView(user, 'Errands');
    await openViewMenu(user, 'Reading');
    await user.press(screen.getByRole('menuitem', { name: 'Rename' }));
    const dialog = within(await screen.findByLabelText('Rename view'));
    await user.clear(dialog.getByLabelText('Name'));
    await user.type(dialog.getByLabelText('Name'), 'Novels');
    await user.press(dialog.getByRole('button', { name: 'Close' }));

    expect(screen.queryByLabelText('Rename view')).not.toBeOnTheScreen();
    expect(await taskViewApi.listTaskViews()).toMatchObject([
      { name: 'Errands' },
      { name: 'Reading' },
    ]);

    await openViewMenu(user, 'Reading');
    await user.press(screen.getByRole('menuitem', { name: 'Delete' }));
    const question = within(await screen.findByLabelText('Delete this view?'));
    await user.press(question.getByRole('button', { name: 'Delete' }));
    await act(() => jest.advanceTimersByTimeAsync(0));

    expect(screen.getByRole('button', { name: 'View, Errands, 1 task' })).toBeOnTheScreen();
    expect(await taskViewApi.listTaskViews()).toMatchObject([{ name: 'Errands' }]);
  });

  it('drops an unsaved sort when the open view is deleted', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const taskApi = new TaskApiFake([toOneStepTask('a', 'Buy milk', 'ready')]);
    const taskViewApi = new TaskViewApiFake([toTaskView(errandsId, 'Errands')]);
    await openTasks(createAppClientsFake({ taskApi, taskViewApi }));
    await chooseView(user, 'Errands');
    await user.press(within(await openSorts(user)).getByRole('button', { name: 'Add sort' }));
    await closeSheet(user);
    await openViewMenu(user, 'Errands');
    await user.press(screen.getByRole('menuitem', { name: 'Delete' }));
    const question = within(await screen.findByLabelText('Delete this view?'));

    await user.press(question.getByRole('button', { name: 'Delete' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(screen.getByRole('button', { name: 'View, All tasks, 1 task' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Save view' })).not.toBeOnTheScreen();
    expect(within(await openSorts(user)).getByText('Sorted by date created.')).toBeOnTheScreen();

    await closeSheet(user);

    expect(within(await openViews(user)).getByText('No views yet.')).toBeOnTheScreen();
    expect(await taskViewApi.listTaskViews()).toEqual([]);
  });
});
