import { screen, userEvent, within } from '@testing-library/react-native';

import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('task details in the task list and the task editor', () => {
  it('shows an overdue daily task due Wed 08:00 as overdue, repeating, Ready, P2, with 2 steps of 15 min in the row and in the editor, and its end only in the editor', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      notes: '',
      groups: [],
      status: 'ready' as const,
      priority: 'high' as const,
      due: { date: '2026-12-16', time: '08:00', isOptional: false },
      repeat: {
        type: 'dueDates' as const,
        ifMissed: 'oweAll' as const,
        rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
        ends: { type: 'afterCount' as const, count: 3, completedCount: 0 },
      },
      title: 'Water the plants',
      steps: [
        {
          id: 's1',
          title: 'Fill the can',
          estimateSeconds: 600,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          finishedRounds: 0,
          finishedLoops: 0,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
        {
          id: 's2',
          title: 'Water each pot',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          finishedRounds: 0,
          finishedLoops: 0,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const clock = new ClockClientFake(new Date('2026-12-18T15:00:00.000Z'));

    await openTasks(createAppClientsFake({ taskApi: new TaskApiFake([task]), clock }));
    const row = await screen.findByRole('link', { name: 'Water the plants, Priority 2, High' });

    expect(within(row).getByLabelText('Wed 08:00, overdue')).toBeOnTheScreen();
    expect(within(row).getByLabelText('Repeats daily')).toBeOnTheScreen();
    expect(within(row).getByLabelText('Ready')).toBeOnTheScreen();
    expect(within(row).getByLabelText('Priority 2, High')).toBeOnTheScreen();
    expect(within(row).getByText('2 steps')).toBeOnTheScreen();
    expect(within(row).getByText('15 min')).toBeOnTheScreen();
    expect(within(row).queryByText(/3 left/)).toBeNull();

    await userEvent.setup().press(row);
    const dueField = await screen.findByLabelText('Due');

    expect(dueField).toHaveDisplayValue('2026-12-16 08:00');
    expect(dueField.props.accessibilityHint).toBe('Overdue');
    expect(screen.getByText('2026-12-16 08:00', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(screen.getByLabelText('Repeats daily, 3 times · 0 done, 3 left')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Status, Ready' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Priority, P2 - High' })).toBeOnTheScreen();
    expect(screen.getByText('2 steps · 15 min')).toBeOnTheScreen();
  });

  it('does not mark the Due field overdue for a task due later', async () => {
    const task = {
      id: 'b',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      notes: '',
      groups: [],
      status: 'ready' as const,
      priority: 'none' as const,
      due: { date: '2026-12-21', time: null, isOptional: false },
      repeat: null,
      title: 'Buy stamps',
      steps: [
        {
          id: 's1',
          title: 'Buy stamps',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          finishedRounds: 0,
          finishedLoops: 0,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const clock = new ClockClientFake(new Date('2026-12-18T15:00:00.000Z'));

    await openTasks(createAppClientsFake({ taskApi: new TaskApiFake([task]), clock }), '/tasks/b');

    expect(await screen.findByLabelText('Due')).toHaveDisplayValue('2026-12-21');
    expect(screen.getByLabelText('Due').props.accessibilityHint).toBeUndefined();
  });
});
