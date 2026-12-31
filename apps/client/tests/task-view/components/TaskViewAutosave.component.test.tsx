import { act, screen, userEvent, within } from '@testing-library/react-native';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { TaskViewApiFake } from '../../_fakes/task-view/task-view-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { openTasks } from '../../_fixtures/task/task-routes';
import { readTaskTitles } from '../../_fixtures/task-view/task-titles';
import { toTaskView } from '../../_fixtures/task-view/task-view';
import {
  chooseView,
  closeSheet,
  openFilters,
  openSorts,
  openViews,
} from '../../_fixtures/task-view/view-tools';
import { watchPageVisibility } from '../../_fixtures/page-visibility';
import { withWebDocument } from '../../_fixtures/web-platform';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('editing a saved task view', () => {
  it('saves a sort on "Replies" by itself after a pause, offers Reset instead of Save view, and resets the sort', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const taskApi = new TaskApiFake([
      {
        id: 'a',
        createdAt: '2026-12-10T10:00:00.000Z',
        lastCompletedAt: null,
        completionCount: 0,
        status: 'ready',
        priority: 'none',
        notes: '',
        due: null,
        repeat: null,
        title: 'Reply to boss',
        groups: [],
        steps: [],
      },
      {
        id: 'b',
        createdAt: '2026-12-10T11:00:00.000Z',
        lastCompletedAt: null,
        completionCount: 0,
        status: 'ready',
        priority: 'none',
        notes: '',
        due: null,
        repeat: null,
        title: 'Reply to Ann',
        groups: [],
        steps: [],
      },
    ]);
    const taskViewApi = new TaskViewApiFake([
      {
        id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
        createdAt: '2026-12-10T10:00:00.000Z',
        name: 'Replies',
        manualOrder: [],
        limit: null,
        filter: { type: 'group', match: 'all', conditions: [] },
        sorts: [],
      },
    ]);

    await openTasks(createAppClientsFake({ taskApi, taskViewApi }));
    const views = await openViews(user);
    await user.press(await within(views).findByRole('button', { name: 'Replies' }));
    await user.press(within(await openSorts(user)).getByRole('button', { name: 'Add sort' }));

    await closeSheet(user);

    expect(screen.getByText('Saving…')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Save view' })).toBeNull();
    expect(readTaskTitles()).toEqual(['Reply to Ann', 'Reply to boss']);

    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(await screen.findByText('All changes saved')).toBeOnTheScreen();
    expect(await taskViewApi.listTaskViews()).toMatchObject([
      { name: 'Replies', sorts: [{ property: 'title', direction: 'ascending' }] },
    ]);

    await user.press(screen.getByRole('button', { name: 'Reset' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(readTaskTitles()).toEqual(['Reply to boss', 'Reply to Ann']);
    expect(await taskViewApi.listTaskViews()).toMatchObject([{ name: 'Replies', sorts: [] }]);
    expect(screen.queryByRole('button', { name: 'Reset' })).toBeNull();
    expect(screen.queryByText('All changes saved')).toBeNull();
  });

  it('still saves a sort added to "Replies" when the Tasks screen closes during the pause', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const taskApi = new TaskApiFake([toOneStepTask('a', 'Buy milk', 'ready')]);
    const taskViewApi = new TaskViewApiFake([
      {
        id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
        createdAt: '2026-12-10T10:00:00.000Z',
        name: 'Replies',
        manualOrder: [],
        limit: null,
        filter: { type: 'group', match: 'all', conditions: [] },
        sorts: [],
      },
    ]);

    await openTasks(createAppClientsFake({ taskApi, taskViewApi }));
    const views = await openViews(user);
    await user.press(await within(views).findByRole('button', { name: 'Replies' }));
    await user.press(within(await openSorts(user)).getByRole('button', { name: 'Add sort' }));
    await screen.unmount();
    await jest.advanceTimersByTimeAsync(0);

    expect(await taskViewApi.listTaskViews()).toMatchObject([
      { name: 'Replies', sorts: [{ property: 'title', direction: 'ascending' }] },
    ]);
  });

  it('keeps a filter with no value through a page reload without saving it, and saves it once it has a value', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const taskApi = new TaskApiFake([toOneStepTask('a', 'Reply to boss', 'ready')]);
    const view = toTaskView('0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c', 'Bills');
    const taskViewApi = new TaskViewApiFake([view]);
    const clients = createAppClientsFake({ taskApi, taskViewApi });

    await withWebDocument(async () => {
      const hidePage = watchPageVisibility();
      await openTasks(clients);
      await chooseView(user, 'Bills');
      const filters = await openFilters(user);
      await user.press(within(filters).getByRole('button', { name: 'Add filter' }));

      expect(screen.getByText('Not saved. Choose a value for each filter.')).toBeOnTheScreen();

      await hidePage();
      await screen.unmount();
      await openTasks({
        ...createAppClientsFake({ taskApi, taskViewApi }),
        keptInput: clients.keptInput,
      });

      expect(await screen.findByRole('button', { name: 'View, Bills, 1 task' })).toBeOnTheScreen();
      expect(
        await screen.findByText('Not saved. Choose a value for each filter.')
      ).toBeOnTheScreen();
      expect(await taskViewApi.listTaskViews()).toEqual([view]);

      const keptFilters = await openFilters(user);
      await user.type(within(keptFilters).getByLabelText('Value'), 'boss');
      await closeSheet(user);
      await act(() => jest.advanceTimersByTimeAsync(1000));

      expect(screen.getByText('All changes saved')).toBeOnTheScreen();
      expect(await taskViewApi.listTaskViews()).toMatchObject([
        { name: 'Bills', filter: { conditions: [{ property: 'title', value: 'boss' }] } },
      ]);
    });
  });
});
