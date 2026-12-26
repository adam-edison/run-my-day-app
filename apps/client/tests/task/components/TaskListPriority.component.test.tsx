import type { Task } from '@run-my-day/core/task';
import { screen, within } from '@testing-library/react-native';

import { createRoutineClients, toRoutine } from '../../_fixtures/routine/routine-editor';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('priority on the task rows of a routine', () => {
  it('shows P1 to P4, names each row with its spoken priority, and shows no flag for No priority', async () => {
    const priorities = ['urgent', 'high', 'medium', 'low', 'none'] as const;
    const titles = ['Call the bank', 'Pay rent', 'Water plants', 'Read a book', 'Buy stamps'];
    const tasks: Task[] = priorities.map((priority, index) => ({
      id: `task-${index}`,
      createdAt: `2026-12-10T1${index}:00:00.000Z`,
      lastCompletedAt: null,
      completionCount: 0,
      status: 'ready' as const,
      priority,
      notes: '',
      due: null,
      repeat: null,
      title: titles[index] ?? '',
      groups: [],
      steps: [
        {
          id: `step-${index}`,
          title: titles[index] ?? '',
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
    }));

    const { clients } = createRoutineClients([toRoutine('morning', 'Morning', tasks)], tasks);
    await openTasks(clients, '/routines/morning');
    await screen.findByRole('link', { name: 'Buy stamps' });
    const rows = screen.getAllByRole('link', { name: /^(Call|Pay|Water|Read|Buy) / });
    const rowNames = rows.map(row => row.props.accessibilityLabel);
    const texts = rows.map(row => within(row).queryByText(/^P\d$/)?.props.children ?? null);
    const marks = rows.map(
      row => within(row).queryByLabelText(/^(Priority \d|No priority)/)?.props['aria-label'] ?? null
    );

    expect(rowNames).toEqual([
      'Call the bank, Priority 1, Urgent',
      'Pay rent, Priority 2, High',
      'Water plants, Priority 3, Medium',
      'Read a book, Priority 4, Low',
      'Buy stamps',
    ]);
    expect(texts).toEqual(['P1', 'P2', 'P3', 'P4', null]);
    expect(marks).toEqual([
      'Priority 1, Urgent',
      'Priority 2, High',
      'Priority 3, Medium',
      'Priority 4, Low',
      null,
    ]);
  });

  it('shows the priority on the title line, before the due date', async () => {
    const tasks: Task[] = [
      {
        id: 'a',
        createdAt: '2026-12-10T10:00:00.000Z',
        lastCompletedAt: null,
        completionCount: 0,
        status: 'ready' as const,
        priority: 'urgent' as const,
        notes: '',
        due: { date: '2026-12-21', time: '08:00', isOptional: false },
        repeat: null,
        title: 'Call the bank',
        groups: [],
        steps: [
          {
            id: 's1',
            title: 'Call the bank',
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
    ];

    const { clients } = createRoutineClients([toRoutine('morning', 'Morning', tasks)], tasks);
    await openTasks(clients, '/routines/morning');
    const row = await screen.findByRole('link', { name: 'Call the bank, Priority 1, Urgent' });
    const labels = within(row)
      .getAllByLabelText(/08:00|^Priority /)
      .map(element => element.props['aria-label']);

    expect(labels).toEqual(['Priority 1, Urgent', 'Mon 08:00']);
  });
});
