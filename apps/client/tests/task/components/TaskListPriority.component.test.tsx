import { screen } from '@testing-library/react-native';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('task list priorities', () => {
  it('shows each set priority in list order and nothing for a task with no priority', async () => {
    const taskApi = new TaskApiFake([
      {
        id: 'a',
        createdAt: '2026-12-10T10:00:00.000Z',
        notes: '',
        due: null,
        repeat: null,
        priority: 'none' as const,
        status: 'ready' as const,
        title: 'Water plants',
        steps: [
          {
            id: 'sa',
            title: 'Water plants',
            estimateSeconds: 300,
            status: 'ready' as const,
            timeSpentSeconds: null,
          },
        ],
      },
      {
        id: 'b',
        createdAt: '2026-12-10T11:00:00.000Z',
        notes: '',
        due: null,
        repeat: null,
        priority: 'low' as const,
        status: 'ready' as const,
        title: 'Clean the stovetop',
        steps: [
          {
            id: 'sb',
            title: 'Clean the stovetop',
            estimateSeconds: 300,
            status: 'ready' as const,
            timeSpentSeconds: null,
          },
        ],
      },
      {
        id: 'c',
        createdAt: '2026-12-10T12:00:00.000Z',
        notes: '',
        due: null,
        repeat: null,
        priority: 'medium' as const,
        status: 'ready' as const,
        title: 'Prep slides',
        steps: [
          {
            id: 'sc',
            title: 'Prep slides',
            estimateSeconds: 300,
            status: 'ready' as const,
            timeSpentSeconds: null,
          },
        ],
      },
      {
        id: 'd',
        createdAt: '2026-12-10T13:00:00.000Z',
        notes: '',
        due: null,
        repeat: null,
        priority: 'high' as const,
        status: 'ready' as const,
        title: 'Call bank',
        steps: [
          {
            id: 'sd',
            title: 'Call bank',
            estimateSeconds: 300,
            status: 'ready' as const,
            timeSpentSeconds: null,
          },
        ],
      },
      {
        id: 'e',
        createdAt: '2026-12-10T14:00:00.000Z',
        notes: '',
        due: null,
        repeat: null,
        priority: 'urgent' as const,
        status: 'ready' as const,
        title: 'Fix sink',
        steps: [
          {
            id: 'se',
            title: 'Fix sink',
            estimateSeconds: 300,
            status: 'ready' as const,
            timeSpentSeconds: null,
          },
        ],
      },
    ]);
    await openTasks(createAppClientsFake({ taskApi }));

    const links = await screen.findAllByRole('link');
    const priorities = screen.getAllByText(/^(No priority|Low|Medium|High|Urgent)$/);

    expect(links.map(link => link.props.children)).toEqual([
      'Water plants',
      'Clean the stovetop',
      'Prep slides',
      'Call bank',
      'Fix sink',
    ]);
    expect(screen.queryByText('No priority')).toBeNull();
    expect(priorities.map(priority => priority.props.children)).toEqual([
      'Low',
      'Medium',
      'High',
      'Urgent',
    ]);
  });
});
