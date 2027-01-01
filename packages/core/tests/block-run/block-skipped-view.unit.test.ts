import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toTestBlock } from '../_fixtures/block/test-block';
import { CalendarDay, toCalendarRead, toEntries } from '../_fixtures/block-run/calendar-day';
import { toTimedEvent } from '../_fixtures/block-run/timed-events';
import { toFilter, toView } from '../_fixtures/routine/routine-views';
import { toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import { toStepTask } from '../_fixtures/routine-run/background-run';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('a block with a view of the tasks that were skipped', () => {
  it('plays both steps of "Clean kitchen", which leaves the view when it starts, and then "Water plants"', async () => {
    const kitchen = toStepTask('Clean kitchen', [
      ['Dishes', 10],
      ['Counters', 5],
    ]);
    const plants = toTask('Water plants', 300);
    const shower = toTask('Shower', 300);
    const filter = toFilter({ property: 'skippedAt', operator: 'isNotEmpty' });
    const catchUp = toView('Catch up', { filter });
    const plantsSkip = {
      taskId: plants.id,
      reason: 'skipped' as const,
      skippedAt: '2026-12-27T07:00:00.000Z',
    };
    const day = new CalendarDay({
      tasks: [kitchen, shower, plants],
      taskViews: [catchUp],
      skippedTasks: [{ ...plantsSkip, taskId: kitchen.id }, plantsSkip],
      blocks: [toTestBlock('Evening', { entries: toEntries([catchUp]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Evening', ['19:00', '20:00'])]),
    });
    await day.openAt('19:00');
    const atStart = day.stepsAhead;

    await day.change({ skippedTasks: [plantsSkip] });
    const afterStart = day.stepsAhead;
    await day.playUntil('19:11');
    const inSecondStep = day.stepsAhead;
    await day.playUntil('19:16');

    expect(atStart).toEqual(['Clean kitchen', 'Clean kitchen', 'Water plants']);
    expect(afterStart).toEqual(['Clean kitchen', 'Clean kitchen', 'Water plants']);
    expect(inSecondStep).toEqual(['Clean kitchen', 'Water plants']);
    expect(day.stepsAhead).toEqual(['Water plants']);
    day.close();
  });
});
