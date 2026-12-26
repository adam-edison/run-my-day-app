import { act, screen, userEvent, within } from '@testing-library/react-native';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { TaskViewApiFake } from '../../_fakes/task-view/task-view-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { chooseInEditorMenu } from '../../_fixtures/form/editor-menu';
import { moveRow } from '../../_fixtures/form/move-row';
import { openAddWindow } from '../../_fixtures/task/add-window';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { openTasks } from '../../_fixtures/task/task-routes';
import {
  changeOpenTaskStatus,
  goBackToTasks,
  openListedTask,
} from '../../_fixtures/task/task-status';
import { readTaskTitles } from '../../_fixtures/task-view/task-titles';
import { toManualTaskView } from '../../_fixtures/task-view/task-view';
import { chooseView, closeSheet, openSorts } from '../../_fixtures/task-view/view-tools';

const milkId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
const rentId = '6e9d7c1f-9e4b-4b54-9e3f-1b2a5a8b0d22';
const bankId = '7fae8d2a-af5c-4c65-8f4a-2c3b6b9c1e33';
const viewId = '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c';
const otherViewId = '1c7b6d2f-3e4a-4f6b-9c8d-0e1f2a3b4c5d';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('the places of tasks in a manual task view', () => {
  it('puts a new task last, and returns a canceled task to its old place once it is Ready again', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const taskApi = new TaskApiFake([
      toOneStepTask(rentId, 'Pay rent', 'ready'),
      toOneStepTask(bankId, 'Call bank', 'ready'),
      toOneStepTask(milkId, 'Buy milk', 'ready'),
    ]);
    const readyView = {
      ...toManualTaskView(viewId, 'My order', [bankId, rentId, milkId]),
      filter: {
        type: 'group' as const,
        match: 'all' as const,
        conditions: [
          {
            type: 'condition' as const,
            property: 'status' as const,
            operator: 'is' as const,
            value: 'ready' as const,
          },
        ],
      },
    };
    const taskViewApi = new TaskViewApiFake([readyView]);
    await openTasks(createAppClientsFake({ taskApi, taskViewApi }));
    await chooseView(user, 'My order');
    await user.type(await openAddWindow(user), 'Fix sink', { submitEditing: true });
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(readTaskTitles()).toEqual(['Call bank', 'Pay rent', 'Buy milk', 'Fix sink']);

    await openListedTask(user, 'Pay rent');
    await changeOpenTaskStatus(user, 'Ready', 'Canceled');
    await goBackToTasks(user);

    expect(readTaskTitles()).toEqual(['Call bank', 'Buy milk', 'Fix sink']);

    await screen.unmount();
    await openTasks(createAppClientsFake({ taskApi, taskViewApi }), `/tasks/${rentId}`);
    await screen.findByRole('button', { name: 'Status, Canceled' });
    await changeOpenTaskStatus(user, 'Canceled', 'Ready');
    await screen.findByText('All changes saved');
    await goBackToTasks(user);
    await chooseView(user, 'My order');

    expect(readTaskTitles()).toEqual(['Call bank', 'Pay rent', 'Buy milk', 'Fix sink']);
  });

  it('shows no handles during a search, and shows them again once the search is empty', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const taskApi = new TaskApiFake([
      toOneStepTask(rentId, 'Pay rent', 'ready'),
      toOneStepTask(milkId, 'Buy milk', 'ready'),
    ]);
    const taskViewApi = new TaskViewApiFake([
      toManualTaskView(viewId, 'My order', [milkId, rentId]),
    ]);
    await openTasks(createAppClientsFake({ taskApi, taskViewApi }));
    await chooseView(user, 'My order');
    await user.press(screen.getByRole('button', { name: 'Search tasks' }));
    const search = await screen.findByLabelText('Search tasks');

    await user.type(search, 'rent');

    expect(readTaskTitles()).toEqual(['Pay rent']);
    expect(screen.queryAllByLabelText(/^Move /)).toHaveLength(0);

    await user.clear(search);

    expect(screen.getAllByLabelText(/^Move /)).toHaveLength(2);
  });

  it('puts the order back with Reset, and never changes the order of another view', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const taskApi = new TaskApiFake([
      toOneStepTask(milkId, 'Buy milk', 'ready'),
      toOneStepTask(bankId, 'Call bank', 'ready'),
      toOneStepTask(rentId, 'Pay rent', 'ready'),
    ]);
    const taskViewApi = new TaskViewApiFake([
      toManualTaskView(viewId, 'My order', [milkId, bankId, rentId]),
      toManualTaskView(otherViewId, 'Other', [milkId, bankId, rentId]),
    ]);
    await openTasks(createAppClientsFake({ taskApi, taskViewApi }));
    await chooseView(user, 'My order');
    await moveRow('Pay rent', 'moveUp');
    await moveRow('Pay rent', 'moveUp');
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(readTaskTitles()).toEqual(['Pay rent', 'Buy milk', 'Call bank']);

    await chooseView(user, 'Other');

    expect(readTaskTitles()).toEqual(['Buy milk', 'Call bank', 'Pay rent']);

    await chooseView(user, 'My order');

    expect(screen.queryByRole('button', { name: 'Reset' })).not.toBeOnTheScreen();

    await moveRow('Call bank', 'moveUp');

    expect(readTaskTitles()).toEqual(['Pay rent', 'Call bank', 'Buy milk']);

    await user.press(screen.getByRole('button', { name: 'Reset' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(readTaskTitles()).toEqual(['Pay rent', 'Buy milk', 'Call bank']);
    expect(await taskViewApi.listTaskViews()).toMatchObject([
      { name: 'My order', manualOrder: [rentId, milkId, bankId] },
      { name: 'Other', manualOrder: [milkId, bankId, rentId] },
    ]);
  });

  it('returns an archived task to its old place, and offers no Manual and no handles in the Archived view', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const taskApi = new TaskApiFake([
      toOneStepTask(milkId, 'Buy milk', 'ready'),
      toOneStepTask(bankId, 'Call bank', 'ready'),
      toOneStepTask(rentId, 'Pay rent', 'ready'),
    ]);
    const taskViewApi = new TaskViewApiFake([
      toManualTaskView(viewId, 'My order', [rentId, bankId, milkId]),
    ]);
    await openTasks(createAppClientsFake({ taskApi, taskViewApi }));
    await chooseView(user, 'My order');
    await openListedTask(user, 'Call bank');
    await chooseInEditorMenu(user, 'Archive task');
    await user.press(screen.getByRole('button', { name: 'Archive' }));
    await screen.findByRole('button', { name: 'Status, Archived' });
    await goBackToTasks(user);

    expect(readTaskTitles()).toEqual(['Pay rent', 'Buy milk']);

    await chooseView(user, 'Archived');
    const sorts = within(await openSorts(user));
    await user.press(sorts.getByRole('button', { name: 'Add sort' }));
    await user.press(sorts.getByRole('button', { name: 'Sort field, Title' }));

    expect(screen.getByRole('menuitem', { name: 'Status' })).toBeOnTheScreen();
    expect(screen.queryByRole('menuitem', { name: 'Manual' })).not.toBeOnTheScreen();

    await user.press(screen.getByRole('menuitem', { name: 'Title' }));
    await closeSheet(user);

    expect(screen.queryAllByLabelText(/^Move /)).toHaveLength(0);

    await openListedTask(user, 'Call bank');
    await changeOpenTaskStatus(user, 'Archived', 'Ready');
    await goBackToTasks(user);
    await chooseView(user, 'My order');

    expect(readTaskTitles()).toEqual(['Pay rent', 'Call bank', 'Buy milk']);
  });
});
