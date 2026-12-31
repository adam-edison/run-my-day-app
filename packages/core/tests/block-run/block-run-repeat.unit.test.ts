import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toTestBlock } from '../_fixtures/block/test-block';
import {
  CalendarDay,
  toCalendarRead,
  toEntries,
  toViewOf,
} from '../_fixtures/block-run/calendar-day';
import { toSteppedTask } from '../_fixtures/block-run/block-play';
import { toTimedEvent } from '../_fixtures/block-run/timed-events';
import { toTask } from '../_fixtures/routine-editor/ready-routine-editor';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('a block that repeats its list', () => {
  it('starts "Work" again at 09:45, and "Reply to boss", which you skipped, stays out', async () => {
    const reply = toTask('Reply to boss', 600);
    const outage = toTask('Fix outage', 1200);
    const limit = { unit: 'tasks' as const, count: 1 };
    const email = { ...toViewOf('Email', ['Reply']), limit };
    const urgent = { ...toViewOf('Urgent', ['Reply', 'Fix']), limit };
    const day = new CalendarDay({
      tasks: [reply, outage],
      taskViews: [email, urgent],
      blocks: [toTestBlock('Work', { isRepeating: true, entries: toEntries([email, urgent]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Work', ['09:00', '10:00'])]),
    });
    await day.openAt('09:10');
    const shown = [day.now];

    await day.send({ type: 'stepSkipped' });
    shown.push(day.now);
    await day.playUntil('09:40');
    shown.push(day.now);
    await day.playUntil('09:45');
    await day.change({ tasks: [...day.lists.tasks, toTask('Fix printer', 300)] });
    shown.push(day.now);
    await day.playUntil('09:59');

    expect(shown).toEqual([
      'Work: Reply to boss, running',
      'Work: Fix outage, running',
      'nothing runs',
      'Work: Fix printer, running',
    ]);
    expect(day.now).toBe('nothing runs');
    expect(day.readStep('Reply to boss')?.status).toBe('ready');
    day.close();
  });

  it('plays each step of "Invoice" once with a view that is limited to 1 minute', async () => {
    const invoice = toSteppedTask('Invoice', [60, 60, 60]);
    const limit = { unit: 'minutes' as const, count: 1 };
    const email = { ...toViewOf('Email', ['Invoice']), limit };
    const day = new CalendarDay({
      tasks: [invoice],
      taskViews: [email],
      blocks: [toTestBlock('Work', { isRepeating: true, entries: toEntries([email]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Work', ['09:00', '10:00'])]),
    });
    await day.openAt('09:00');

    await day.playUntil('09:05');

    const [run] = day.ends;
    expect(run?.stepRuns.map(({ stepId }) => stepId)).toEqual(invoice.steps.map(({ id }) => id));
    expect(day.now).toBe('nothing runs');
    day.close();
  });
});
