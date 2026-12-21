import { screen, within } from '@testing-library/react-native';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('long task list', () => {
  it('draws only a window of the rows when the user has 3,000 tasks', async () => {
    const taskApi = new TaskApiFake(
      Array.from({ length: 3000 }, (_, index) => ({
        id: `task-${index}`,
        createdAt: '2026-12-10T10:00:00.000Z',
        lastCompletedAt: null,
        completionCount: 0,
        status: 'ready' as const,
        priority: 'none' as const,
        notes: '',
        due: null,
        repeat: null,
        title: `Task ${index + 1}`,
        groups: [],
        steps: [
          {
            id: `step-${index}`,
            title: `Task ${index + 1}`,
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
      }))
    );
    const clients = createAppClientsFake({ taskApi });

    await openTasks(clients);

    const list = await screen.findByLabelText('Tasks');
    const rows = within(list).getAllByRole('link');
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.length).toBeLessThanOrEqual(40);
  });
});
