import { userEvent, within } from '@testing-library/react-native';

import { FailingOnceTaskViewApiFake } from '../../_fakes/task-view/failing-once-task-view-api.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { openTasks } from '../../_fixtures/task/task-routes';
import { openViews } from '../../_fixtures/task-view/view-tools';

describe('task view picker when the views fail to load', () => {
  it('says the views could not load, and shows them after Try again', async () => {
    const user = userEvent.setup();
    const emptyFilter = { type: 'group' as const, match: 'all' as const, conditions: [] };
    const taskApi = new TaskApiFake([toOneStepTask('a', 'Buy milk', 'ready')]);
    const taskViewApi = new FailingOnceTaskViewApiFake([
      {
        id: 'v1',
        createdAt: '2026-12-01T15:00:00.000Z',
        name: 'Email',
        manualOrder: [],
        limit: null,
        filter: emptyFilter,
        sorts: [],
      },
    ]);

    await openTasks(createAppClientsFake({ taskApi, taskViewApi }));
    const views = await openViews(user);
    expect(await within(views).findByText('Could not load your views.')).toBeOnTheScreen();
    await user.press(within(views).getByRole('button', { name: 'Try again' }));

    expect(await within(views).findByRole('button', { name: 'Email' })).toBeOnTheScreen();
  });
});
