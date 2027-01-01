import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toTaskWithSteps } from '../_fixtures/announcement/announced-run';
import { toTestBlock } from '../_fixtures/block/test-block';
import {
  CalendarDay,
  toCalendarRead,
  toEntries,
  toViewOf,
} from '../_fixtures/block-run/calendar-day';
import { toTimedEvent } from '../_fixtures/block-run/timed-events';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the end of a paused block', () => {
  it('is said before the start of the next block', async () => {
    const shower = toTaskWithSteps('Shower', [{ title: 'Shower', estimateSeconds: 1800 }]);
    const report = toTaskWithSteps('Report', [{ title: 'Report', estimateSeconds: 3600 }]);
    const morning = toViewOf('Morning view', ['Shower']);
    const work = toViewOf('Work view', ['Report']);
    const day = new CalendarDay({
      tasks: [shower, report],
      taskViews: [morning, work],
      blocks: [
        toTestBlock('Morning', { entries: toEntries([morning]), announcesWarning: false }),
        toTestBlock('Work', { entries: toEntries([work]), announcesWarning: false }),
      ],
      calendarRead: toCalendarRead([
        toTimedEvent('first', 'Morning', ['07:00', '07:30']),
        toTimedEvent('second', 'Work', ['07:30', '09:00']),
      ]),
    });
    await day.openAt('06:59');
    const listener = day.listen();
    await day.playUntil('07:20');
    await day.send({ type: 'paused' });

    await day.playUntil('07:31');

    expect(listener.readHeard().slice(2)).toEqual([
      '07:30:00 Morning ended',
      '07:30:01 Work',
      '07:30:03 Report',
    ]);
    day.close();
  });
});
