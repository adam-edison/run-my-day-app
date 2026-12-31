import { act, screen, userEvent, within } from '@testing-library/react-native';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { TaskViewApiFake } from '../../_fakes/task-view/task-view-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { openTasks } from '../../_fixtures/task/task-routes';
import { closeSheet, openSorts, openViews } from '../../_fixtures/task-view/view-tools';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('renaming and deleting a saved task view', () => {
  it('renames "Reading" to "Books" from its row menu and keeps "Errands" open', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const taskApi = new TaskApiFake([toOneStepTask('a', 'Buy milk', 'ready')]);
    const taskViewApi = new TaskViewApiFake([
      {
        id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
        createdAt: '2026-12-10T10:00:00.000Z',
        name: 'Errands',
        manualOrder: [],
        limit: null,
        filter: { type: 'group', match: 'all', conditions: [] },
        sorts: [],
      },
      {
        id: '1c7b6d2f-3e4a-4f6b-9c8d-0e1f2a3b4c5d',
        createdAt: '2026-12-10T11:00:00.000Z',
        name: 'Reading',
        manualOrder: [],
        limit: null,
        filter: { type: 'group', match: 'all', conditions: [] },
        sorts: [],
      },
    ]);

    await openTasks(createAppClientsFake({ taskApi, taskViewApi }));
    const views = await openViews(user);
    await user.press(await within(views).findByRole('button', { name: 'Errands' }));
    await user.press(
      within(await openViews(user)).getByRole('button', { name: 'More for Reading' })
    );
    await user.press(screen.getByRole('menuitem', { name: 'Rename' }));
    const dialog = await screen.findByLabelText('Rename view');
    const name = within(dialog).getByLabelText('Name');
    await user.clear(name);
    await user.press(within(dialog).getByRole('button', { name: 'Save' }));

    expect(within(dialog).getByText('Enter a name.')).toBeOnTheScreen();

    await user.type(name, 'Books');
    await user.press(within(dialog).getByRole('button', { name: 'Save' }));
    await act(() => jest.advanceTimersByTimeAsync(0));

    expect(screen.queryByLabelText('Rename view')).toBeNull();
    expect(screen.getByRole('button', { name: 'View, Errands, 1 task' })).toBeOnTheScreen();
    expect(within(await openViews(user)).getByRole('button', { name: 'Books' })).toBeOnTheScreen();
    expect(await taskViewApi.listTaskViews()).toMatchObject([
      { name: 'Errands' },
      { name: 'Books' },
    ]);
  });

  it('asks before deleting the open "Errands", then shows All tasks', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const taskApi = new TaskApiFake([toOneStepTask('a', 'Buy milk', 'ready')]);
    const taskViewApi = new TaskViewApiFake([
      {
        id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
        createdAt: '2026-12-10T10:00:00.000Z',
        name: 'Errands',
        manualOrder: [],
        limit: null,
        filter: { type: 'group', match: 'all', conditions: [] },
        sorts: [],
      },
    ]);

    await openTasks(createAppClientsFake({ taskApi, taskViewApi }));
    const views = await openViews(user);
    await user.press(await within(views).findByRole('button', { name: 'Errands' }));
    await user.press(
      within(await openViews(user)).getByRole('button', { name: 'More for Errands' })
    );
    await user.press(screen.getByRole('menuitem', { name: 'Delete' }));
    const dialog = await screen.findByLabelText('Delete this view?');
    await user.press(within(dialog).getByRole('button', { name: 'Cancel' }));

    const keptViews = await openViews(user);
    expect(within(keptViews).getByRole('button', { name: 'Errands' })).toBeOnTheScreen();

    await user.press(within(keptViews).getByRole('button', { name: 'More for Errands' }));
    await user.press(screen.getByRole('menuitem', { name: 'Delete' }));
    await user.press(
      within(await screen.findByLabelText('Delete this view?')).getByRole('button', {
        name: 'Delete',
      })
    );
    await act(() => jest.advanceTimersByTimeAsync(0));

    expect(screen.getByRole('button', { name: 'View, All tasks, 1 task' })).toBeOnTheScreen();
    const emptyViews = await openViews(user);
    expect(within(emptyViews).queryByRole('button', { name: 'Errands' })).toBeNull();
    expect(within(emptyViews).getByText('No views yet.')).toBeOnTheScreen();
    expect(await taskViewApi.listTaskViews()).toEqual([]);
  });

  it('shows "This view was deleted on another device." and keeps an unsaved sort when the autosave finds "Errands" gone', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const taskApi = new TaskApiFake([toOneStepTask('a', 'Buy milk', 'ready')]);
    const taskViewApi = new TaskViewApiFake([
      {
        id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
        createdAt: '2026-12-10T10:00:00.000Z',
        name: 'Errands',
        manualOrder: [],
        limit: null,
        filter: { type: 'group', match: 'all', conditions: [] },
        sorts: [],
      },
    ]);

    await openTasks(createAppClientsFake({ taskApi, taskViewApi }));
    const views = await openViews(user);
    await user.press(await within(views).findByRole('button', { name: 'Errands' }));
    await user.press(within(await openSorts(user)).getByRole('button', { name: 'Add sort' }));
    await taskViewApi.deleteTaskView({ id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c' });
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(within(screen.getByLabelText('Sorts')).getByText('Sort by')).toBeOnTheScreen();

    await closeSheet(user);

    expect(screen.getByText('This view was deleted on another device.')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'View, All tasks, 1 task' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Save view' })).toBeOnTheScreen();
  });
});
