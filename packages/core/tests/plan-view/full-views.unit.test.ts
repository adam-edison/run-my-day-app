import { describe, expect, it } from 'vitest';

import { toTestBlock } from '../_fixtures/block/test-block';
import { toEntries, toViewOf } from '../_fixtures/block-run/calendar-day';
import { timed } from '../_fixtures/day-timeline/utc-day';
import { openBlockPlan, readBlockWeek } from '../_fixtures/plan-view/one-block-plan';
import { openPlanView, readOverbooked } from '../_fixtures/plan-view/plan-days';
import { toRoutine, toTask } from '../_fixtures/routine-editor/ready-routine-editor';

describe('a block with a view that has more tasks than fit', () => {
  it.each([
    { title: 'without a limit', limit: null },
    { title: 'with a limit of 90 minutes', limit: { unit: 'minutes' as const, count: 90 } },
    { title: 'with a limit of 100 tasks', limit: { unit: 'tasks' as const, count: 100 } },
  ])('shows only the 2 of 200 tasks that fit, and is not overbooked, $title', ({ limit }) => {
    const mail = { ...toViewOf('Mail', ['Reply']), limit };
    const work = toTestBlock('Work', { entries: toEntries([mail]) });
    const input = {
      now: '2026-03-02T06:00',
      daysAhead: 2,
      events: [timed('Work', '2026-03-02T09:00', '2026-03-02T10:00')],
      blocks: [work],
      taskViews: [mail],
      tasks: Array.from({ length: 200 }, () => toTask('Reply', 1800)),
    };

    expect(openPlanView(input, 'overbooked').days).toEqual([]);
    expect(readBlockWeek(openBlockPlan(input, work))).toEqual([
      'Today 2 | 9:00 | 1 h of 1 h',
      '- Reply, 30 min',
      '- Reply, 30 min',
      'Tue 3 | Not on this day',
      'Wed 4 | Not on this day',
    ]);
  });

  it('is overbooked by a routine after the view, and not by the tasks of a view inside a routine', () => {
    const replies = [toTask('Reply to Ann', 3000), toTask('Reply to Bo', 3000)];
    const inbox = toViewOf('Inbox', ['Reply']);
    const stretch = toTask('Stretch', 900);
    const stretching = toRoutine('Stretch routine', [stretch]);
    const mailing = toRoutine('Mail routine', [{ ...inbox, tasks: replies }]);

    const page = openPlanView(
      {
        now: '2026-03-02T06:00',
        events: [
          timed('Mail', '2026-03-02T07:00', '2026-03-02T07:30'),
          timed('Work', '2026-03-02T09:00', '2026-03-02T10:00'),
        ],
        blocks: [
          toTestBlock('Mail', { entries: toEntries([mailing]) }),
          toTestBlock('Work', { entries: toEntries([inbox, stretching]) }),
        ],
        routines: [mailing, stretching],
        taskViews: [inbox],
        tasks: [...replies, stretch],
      },
      'overbooked'
    );

    expect(readOverbooked(page)).toEqual(['Monday, Mar 2 | 9:00 Work | 15']);
  });
});
