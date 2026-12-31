import { describe, expect, it } from 'vitest';

import { toTaskViewTasks } from '../../src/task-view/task-view-tasks.helpers';
import { toNewYorkContext, toTitles, toViewTask } from '../_fixtures/task-view/view-tasks';

describe('task view of a due time with a time zone', () => {
  it('matches "Call Tokyo office" by December 22, its date in New York, and not by December 23', () => {
    const callOffice = toViewTask({
      title: 'Call Tokyo office',
      due: { date: '2026-12-23', time: '01:00', timeZone: 'Asia/Tokyo', isOptional: false },
    });
    const context = toNewYorkContext('2026-12-22T14:00:00.000Z');
    const [onTuesday, onWednesday] = ['2026-12-22', '2026-12-23'].map(value =>
      toTaskViewTasks(
        {
          filter: {
            type: 'group',
            match: 'all',
            conditions: [{ type: 'condition', property: 'due', operator: 'is', value }],
          },
          sorts: [],
        },
        [callOffice],
        context
      )
    );

    expect(toTitles(onTuesday ?? [])).toEqual(['Call Tokyo office']);
    expect(onWednesday).toEqual([]);
  });

  it('sorts "Call Tokyo office" as due December 22 at 11:00 in New York', () => {
    const tasks = [
      toViewTask({
        title: 'Buy gifts',
        due: { date: '2026-12-22', time: '12:00', isOptional: false },
      }),
      toViewTask({
        title: 'Call Tokyo office',
        due: { date: '2026-12-23', time: '01:00', timeZone: 'Asia/Tokyo', isOptional: false },
      }),
      toViewTask({
        title: 'Pay rent',
        due: { date: '2026-12-22', time: '10:00', isOptional: false },
      }),
    ];

    const shown = toTaskViewTasks(
      {
        filter: { type: 'group', match: 'all', conditions: [] },
        sorts: [{ property: 'due', direction: 'ascending' }],
      },
      tasks,
      toNewYorkContext('2026-12-22T14:00:00.000Z')
    );

    expect(toTitles(shown)).toEqual(['Pay rent', 'Call Tokyo office', 'Buy gifts']);
  });
});
