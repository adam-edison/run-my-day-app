import { screen, userEvent } from '@testing-library/react-native';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('app navigation back button', () => {
  it('shows a back button in place of the tabs in the task editor and returns with it', async () => {
    const taskApi = new TaskApiFake([
      {
        id: 'a',
        createdAt: '2026-12-10T10:00:00.000Z',
        lastCompletedAt: null,
        completionCount: 0,
        status: 'ready' as const,
        priority: 'none' as const,
        notes: '',
        due: null,
        repeat: null,
        title: 'Pay rent',
        groups: [],
        steps: [
          {
            id: 's1',
            title: 'Pay rent',
            estimateSeconds: 300,
            loopCount: 1,
            waitForDone: false,
            groupId: null,
            status: 'ready' as const,
            timeSpentSeconds: null,
            finishedRounds: 0,
            finishedLoops: 0,
          },
        ],
      },
    ]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const back = await screen.findByRole('button', { name: 'Back to tasks' });

    expect(screen.queryByLabelText('Plan pages')).toBeNull();

    await userEvent.setup().press(back);

    expect(await screen.findByRole('tab', { name: 'Tasks' })).toBeSelected();
  });
});
