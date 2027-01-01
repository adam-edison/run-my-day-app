import { describe, expect, it } from 'vitest';

import { toBlockChoices } from '../../src/block-screen/block-screen';
import { toRoutine, toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import { toTestView } from '../_fixtures/task-view/test-view';

describe('what you can add to a block', () => {
  it('offers the routines that are not archived with their time, and your task views with their open tasks', () => {
    const tasks = [
      toTask('Shower', 600),
      toTask('Write', 1200),
      { ...toTask('Call bank', 300), status: 'done' as const },
    ];
    const routine = toRoutine('Morning routine', [toTask('Dress', 900)]);
    const oldRoutine = { ...toRoutine('Old routine', []), isArchived: true };

    const { routines, views } = toBlockChoices({
      blocks: [],
      routines: [routine, oldRoutine],
      tasks,
      taskViews: [toTestView('Everything')],
      labels: [],
      skippedTasks: [],
      calendarRead: { events: [], lastReadAt: null, blocksCalendarReads: [], daysAhead: 2 },
      dayAndTimeHistory: [],
      deviceTimeZone: 'UTC',
      now: '2026-12-28T06:00:00.000Z',
    });

    expect(routines.map(({ name, text }) => [name, text])).toEqual([['Morning routine', '15 min']]);
    expect(views).toEqual([
      { name: 'Everything', text: '2 tasks', content: { taskViewId: expect.any(String) } },
    ]);
  });
});
