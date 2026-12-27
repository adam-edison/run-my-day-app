import { screen, userEvent } from '@testing-library/react-native';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { TaskViewApiFake } from '../../_fakes/task-view/task-view-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { chooseInEditorMenu } from '../../_fixtures/form/editor-menu';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { openTasks } from '../../_fixtures/task/task-routes';
import { readTaskTitles } from '../../_fixtures/task-view/task-titles';
import { toTaskView } from '../../_fixtures/task-view/task-view';
import { chooseView } from '../../_fixtures/task-view/view-tools';

const REPLIES_VIEW = {
  ...toTaskView('5b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c', 'Replies'),
  filter: {
    type: 'group' as const,
    match: 'all' as const,
    conditions: [
      {
        type: 'condition' as const,
        property: 'title' as const,
        operator: 'contains' as const,
        value: 'reply',
      },
    ],
  },
};

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('the open task view when its tasks change', () => {
  it('stays open, and drops a task whose new name does not match', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const taskApi = new TaskApiFake([
      toOneStepTask('1b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c', 'Reply to boss', 'ready'),
      toOneStepTask('3b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c', 'Reply to Ann', 'ready'),
    ]);
    const taskViewApi = new TaskViewApiFake([REPLIES_VIEW]);
    await openTasks(createAppClientsFake({ taskApi, taskViewApi }));
    await chooseView(user, 'Replies');
    const titlesAtFirst = readTaskTitles();

    await user.press(screen.getByRole('link', { name: 'Reply to boss' }));
    await user.clear(await screen.findByLabelText('Title'));
    await user.type(screen.getByLabelText('Title'), 'Pay the boss');
    await screen.findByText('All changes saved');
    await user.press(screen.getByRole('button', { name: 'Back to tasks' }));
    await screen.findByRole('button', { name: 'View, Replies, 1 task' });

    expect(titlesAtFirst).toEqual(['Reply to boss', 'Reply to Ann']);
    expect(readTaskTitles()).toEqual(['Reply to Ann']);
  });

  it('stays open, and drops an archived task', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const taskApi = new TaskApiFake([
      toOneStepTask('1b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c', 'Reply to boss', 'ready'),
      toOneStepTask('3b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c', 'Reply to Ann', 'ready'),
    ]);
    const taskViewApi = new TaskViewApiFake([REPLIES_VIEW]);
    await openTasks(createAppClientsFake({ taskApi, taskViewApi }));
    await chooseView(user, 'Replies');
    const titlesAtFirst = readTaskTitles();

    await user.press(screen.getByRole('link', { name: 'Reply to boss' }));
    await chooseInEditorMenu(user, 'Archive task');
    await user.press(screen.getByRole('button', { name: 'Archive' }));
    await screen.findByText('Archived, read-only');
    await user.press(screen.getByRole('button', { name: 'Back to tasks' }));
    await screen.findByRole('button', { name: 'View, Replies, 1 task' });

    expect(titlesAtFirst).toEqual(['Reply to boss', 'Reply to Ann']);
    expect(readTaskTitles()).toEqual(['Reply to Ann']);
  });

  it('stays open, and keeps a Done task', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const taskApi = new TaskApiFake([
      toOneStepTask('1b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c', 'Reply to boss', 'ready'),
      toOneStepTask('3b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c', 'Reply to Ann', 'ready'),
    ]);
    const taskViewApi = new TaskViewApiFake([REPLIES_VIEW]);
    await openTasks(createAppClientsFake({ taskApi, taskViewApi }));
    await chooseView(user, 'Replies');
    const titlesAtFirst = readTaskTitles();

    await user.press(screen.getByRole('link', { name: 'Reply to boss' }));
    await user.press(await screen.findByRole('button', { name: 'Status, Ready' }));
    await user.press(screen.getByRole('menuitem', { name: 'Done' }));
    await user.press(screen.getByRole('button', { name: 'Complete all steps' }));
    await screen.findByText('Done, read-only');
    await user.press(screen.getByRole('button', { name: 'Back to tasks' }));
    await screen.findByRole('button', { name: 'View, Replies, 2 tasks' });

    expect(readTaskTitles()).toEqual(titlesAtFirst);
    expect(screen.getByLabelText('Done')).toBeOnTheScreen();
  });
});
