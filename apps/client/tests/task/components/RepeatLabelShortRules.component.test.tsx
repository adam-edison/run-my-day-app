import type { Task } from '@run-my-day/core/task';
import { screen, within } from '@testing-library/react-native';

import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { createRoutineClients, toRoutine } from '../../_fixtures/routine/routine-editor';
import { rows, steps } from '../../_fixtures/task/short-repeat-rules';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('short repeat rules on the task rows of a routine', () => {
  it.each([
    [0, 5],
    [5, 10],
    [10, 14],
  ])(
    'gives rows %i to %i their short repeat text, and a one-time task no repeat',
    async (from, to) => {
      const shown = rows.slice(from, to);
      const tasks: Task[] = shown.map(({ title, repeat }, index) => ({
        id: `task-${index}`,
        createdAt: '2026-12-10T10:00:00.000Z',
        lastCompletedAt: null,
        completionCount: 0,
        status: 'ready' as const,
        priority: 'none' as const,
        notes: '',
        title,
        groups: [],
        steps,
        due: { date: '2026-12-21', time: null, isOptional: false },
        repeat,
      }));
      const clock = new ClockClientFake(new Date('2026-12-18T15:00:00.000Z'));

      const { clients } = createRoutineClients([toRoutine('morning', 'Morning', tasks)], tasks, {
        clock,
      });
      await openTasks(clients, '/routines/morning');

      await screen.findByRole('link', { name: shown.at(-1)?.title ?? '' });
      const repeatNames = shown.map(({ title }) => {
        const row = screen.getByRole('link', { name: title });
        return within(row).queryByLabelText(/^Repeats /)?.props['aria-label'] ?? null;
      });
      expect(repeatNames).toEqual(shown.map(({ label }) => label));
    }
  );
});
