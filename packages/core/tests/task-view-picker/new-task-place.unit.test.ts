import { describe, expect, it } from 'vitest';

import {
  toDraftQuery,
  toNewTaskPlace,
  toPickedTasks,
} from '../../src/task-view-picker/task-view-picker';
import { startTaskViewPicker } from '../_fixtures/task-view/started-task-view-picker';
import { toTestView } from '../_fixtures/task-view/test-view';
import { toAllFilter } from '../_fixtures/task-view/view-filters';
import { toNewYorkPickedInput, toViewTask } from '../_fixtures/task-view/view-tasks';

const now = '2026-12-16T15:00:00.000Z';

describe('where the Tasks page shows a new task', () => {
  it.each([
    { title: 'Water the herbs', date: '2026-12-16', place: { type: 'openList', index: 1 } },
    { title: 'Pack for the trip', date: '2026-12-17', place: { type: 'allTasks' } },
  ])('gives $place.type for "$title" on $date in the view "Due today"', async example => {
    const isToday = { property: 'due', operator: 'is', value: { daysFromToday: 0 } } as const;
    const dueToday = { ...toTestView('Due today'), filter: toAllFilter(isToday) };
    const actor = await startTaskViewPicker({ taskViews: [dueToday] });
    actor.send({ type: 'viewChosen', id: dueToday.id });
    const { context } = actor.getSnapshot();
    const rent = toViewTask({
      title: 'Pay rent',
      due: { date: '2026-12-16', time: null, isOptional: false },
    });
    const added = toViewTask({
      title: example.title,
      due: { date: example.date, time: null, isOptional: false },
    });

    const placedTasks = toPickedTasks(
      toNewYorkPickedInput([rent, added], toDraftQuery(context), now)
    );

    expect(toNewTaskPlace({ context, placedTasks, taskId: added.id })).toEqual(example.place);
  });

  it.each([
    { title: 'Call the plumber', place: { type: 'openList', index: 0 } },
    { title: 'Buy oat milk', place: { type: 'hidden' } },
  ])(
    'gives $place.type for "$title" in "All tasks" with an unsaved filter for "call"',
    async example => {
      const isCall = { property: 'title', operator: 'contains', value: 'call' } as const;
      const draft = { filter: toAllFilter(isCall), sorts: [], limit: null };
      const actor = await startTaskViewPicker({});
      actor.send({ type: 'editRestored', edit: { viewId: null, draft, saveName: '' } });
      const { context } = actor.getSnapshot();
      const added = toViewTask({ title: example.title });

      const placedTasks = toPickedTasks(toNewYorkPickedInput([added], toDraftQuery(context), now));

      expect(toNewTaskPlace({ context, placedTasks, taskId: added.id })).toEqual(example.place);
    }
  );
});
