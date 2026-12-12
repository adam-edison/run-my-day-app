import { screen } from '@testing-library/react-native';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('task list rows', () => {
  it('says every task is Done or Canceled when the switch hides them all', async () => {
    const taskApi = new TaskApiFake([
      {
        id: 'b',
        createdAt: '2026-12-10T11:00:00.000Z',
        priority: 'none' as const,
        status: 'done' as const,
        title: 'Buy stamps',
        steps: [
          {
            id: 's2',
            title: 'Buy stamps',
            estimateSeconds: 1200,
            loopCount: 1,
            status: 'done' as const,
            timeSpentSeconds: 2100,
            groupId: null,
          },
        ],
        groups: [],
      },
    ]);
    await openTasks(createAppClientsFake({ taskApi }));

    expect(await screen.findByText('Every task is Done or Canceled.')).toBeOnTheScreen();
    expect(screen.queryByRole('link', { name: 'Buy stamps' })).toBeNull();
  });
});
