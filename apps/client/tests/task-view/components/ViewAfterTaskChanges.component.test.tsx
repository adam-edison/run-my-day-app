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

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('the open task view when its tasks change', () => {
  it('stays open, and drops a renamed and an archived task, but keeps a Done task', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const taskApi = new TaskApiFake([
      toOneStepTask('1b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c', 'Reply to boss', 'ready'),
      toOneStepTask('2b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c', 'Reply to Sam', 'ready'),
      toOneStepTask('3b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c', 'Reply to Ann', 'ready'),
      toOneStepTask('4b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c', 'Pay rent', 'ready'),
    ]);
    const repliesFilter = {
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
    };
    const replies = {
      ...toTaskView('5b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c', 'Replies'),
      filter: repliesFilter,
    };
    const taskViewApi = new TaskViewApiFake([replies]);
    await openTasks(createAppClientsFake({ taskApi, taskViewApi }));
    await chooseView(user, 'Replies');
    const titlesAtFirst = readTaskTitles();

    await user.press(screen.getByRole('link', { name: 'Reply to boss' }));
    await user.clear(await screen.findByLabelText('Title'));
    await user.type(screen.getByLabelText('Title'), 'Pay the boss back');
    await screen.findByText('All changes saved');
    await user.press(screen.getByRole('button', { name: 'Back to tasks' }));
    await screen.findByRole('button', { name: 'View, Replies, 2 tasks' });
    const titlesAfterRename = readTaskTitles();

    await user.press(screen.getByRole('link', { name: 'Reply to Sam' }));
    await chooseInEditorMenu(user, 'Archive task');
    await user.press(screen.getByRole('button', { name: 'Archive' }));
    await screen.findByText('Archived, read-only');
    await user.press(screen.getByRole('button', { name: 'Back to tasks' }));
    await screen.findByRole('button', { name: 'View, Replies, 1 task' });
    const titlesAfterArchive = readTaskTitles();

    await user.press(screen.getByRole('link', { name: 'Reply to Ann' }));
    await user.press(await screen.findByRole('button', { name: 'Status, Ready' }));
    await user.press(screen.getByRole('menuitem', { name: 'Done' }));
    await user.press(screen.getByRole('button', { name: 'Complete all steps' }));
    await screen.findByText('Done, read-only');
    await user.press(screen.getByRole('button', { name: 'Back to tasks' }));
    await screen.findByRole('button', { name: 'View, Replies, 1 task' });

    expect(titlesAtFirst).toEqual(['Reply to boss', 'Reply to Sam', 'Reply to Ann']);
    expect(titlesAfterRename).toEqual(['Reply to Sam', 'Reply to Ann']);
    expect(titlesAfterArchive).toEqual(['Reply to Ann']);
    expect(readTaskTitles()).toEqual(['Reply to Ann']);
    expect(screen.getByLabelText('Done')).toBeOnTheScreen();
  });
});
