import { screen, within } from '@testing-library/react-native';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('priority on task list rows', () => {
  it('shows P1 to P4 with their spoken names, and nothing for No priority', async () => {
    const priorities = ['urgent', 'high', 'medium', 'low', 'none'] as const;
    const titles = ['Call the bank', 'Pay rent', 'Water plants', 'Read a book', 'Buy stamps'];
    const taskApi = new TaskApiFake(
      priorities.map((priority, index) => ({
        id: `task-${index}`,
        createdAt: `2026-12-10T1${index}:00:00.000Z`,
        status: 'ready' as const,
        priority,
        due: null,
        repeat: null,
        title: titles[index] ?? '',
        steps: [
          {
            id: `step-${index}`,
            title: titles[index] ?? '',
            estimateSeconds: 300,
            status: 'ready' as const,
            timeSpentSeconds: null,
          },
        ],
      }))
    );

    await openTasks(createAppClientsFake({ taskApi }));
    await screen.findByRole('link', { name: 'Buy stamps' });
    const marks = titles.map(title => {
      const row = screen.getByRole('link', { name: title });
      return within(row).queryByLabelText(/^Priority \d/)?.props['aria-label'] ?? null;
    });
    const texts = titles.map(title => {
      const row = screen.getByRole('link', { name: title });
      return within(row).queryByText(/^P\d$/)?.props.children ?? null;
    });

    expect(marks).toEqual([
      'Priority 1, Urgent',
      'Priority 2, High',
      'Priority 3, Medium',
      'Priority 4, Low',
      null,
    ]);
    expect(texts).toEqual(['P1', 'P2', 'P3', 'P4', null]);
  });

  it('shows the priority after the due date', async () => {
    const taskApi = new TaskApiFake([
      {
        id: 'a',
        createdAt: '2026-12-10T10:00:00.000Z',
        status: 'ready' as const,
        priority: 'urgent' as const,
        due: { date: '2026-12-21', time: '08:00' },
        repeat: null,
        title: 'Call the bank',
        steps: [
          {
            id: 's1',
            title: 'Call the bank',
            estimateSeconds: 300,
            status: 'ready' as const,
            timeSpentSeconds: null,
          },
        ],
      },
    ]);

    await openTasks(createAppClientsFake({ taskApi }));
    const row = await screen.findByRole('link', { name: 'Call the bank' });
    const labels = within(row)
      .getAllByLabelText(/08:00|^Priority /)
      .map(element => element.props['aria-label']);

    expect(labels.slice(-2)).toEqual([expect.stringMatching(/08:00/), 'Priority 1, Urgent']);
  });
});
