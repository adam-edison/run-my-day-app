import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toTestBlock } from '../_fixtures/block/test-block';
import { toSteppedTask } from '../_fixtures/block-run/block-play';
import { CalendarDay, toCalendarRead, toEntries } from '../_fixtures/block-run/calendar-day';
import { toTimedEvent } from '../_fixtures/block-run/timed-events';
import { toRoutine } from '../_fixtures/routine-editor/ready-routine-editor';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('a step in the background that you end during the block "Housework"', () => {
  it.each([
    { type: 'backgroundDone' as const, wash: 'done', laundry: 'done' },
    { type: 'backgroundSkipped' as const, wash: 'ready', laundry: 'ready' },
  ])('plays Laundry only once after $type', async ({ type, wash, laundry: status }) => {
    const laundry = toSteppedTask('Laundry', [2700, 300]);
    const steps = laundry.steps.map((step, index) => ({ ...step, runsInBackground: index === 0 }));
    const vacuum = toSteppedTask('Vacuum', [600]);
    const dust = toSteppedTask('Dust', [600]);
    const routine = toRoutine('Chores', [{ ...laundry, steps }, vacuum, dust]);
    const day = new CalendarDay({
      tasks: [{ ...laundry, steps }, vacuum, dust],
      routines: [routine],
      blocks: [toTestBlock('Housework', { entries: toEntries([routine]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Housework', ['09:00', '10:00'])]),
    });
    await day.openAt('09:00');
    await day.playUntil('09:05');
    const [task] = day.state.background;

    await day.send({ type, id: task?.id ?? '', stepIndex: 0 });
    const played = [day.now];
    await day.playUntil('09:11');
    played.push(day.now);
    await day.playUntil('09:16');
    played.push(day.now);
    await day.playUntil('09:26');
    played.push(day.now);

    expect(played).toEqual([
      'Housework: Vacuum, running',
      'Housework: Laundry, running',
      'Housework: Dust, running',
      'nothing runs',
    ]);
    expect(day.readTask('Laundry')?.steps.map(step => step.status)).toEqual([wash, 'done']);
    expect(day.readTask('Laundry')?.status).toBe(status);
    day.close();
  });
});
