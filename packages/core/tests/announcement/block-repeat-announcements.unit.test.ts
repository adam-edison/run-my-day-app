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

describe('the announcements of a block that repeats its list', () => {
  it('plans no "Work ended" for the end of a round, and says it when no work is left', async () => {
    const email = toTaskWithSteps('Email', [{ title: 'Email', estimateSeconds: 600 }]);
    const report = toTaskWithSteps('Report', [{ title: 'Report', estimateSeconds: 600 }]);
    const limit = { unit: 'tasks' as const, count: 1 };
    const inbox = { ...toViewOf('Inbox', ['Email', 'Report']), limit };
    const day = new CalendarDay({
      tasks: [email, report],
      taskViews: [inbox],
      blocks: [
        toTestBlock('Work', {
          entries: toEntries([inbox]),
          isRepeating: true,
          announcesWarning: false,
        }),
      ],
      calendarRead: toCalendarRead([toTimedEvent('work', 'Work', ['07:00', '07:30'])]),
    });
    await day.openAt('06:59');
    const listener = day.listen();

    await day.playUntil('07:09');
    const planned = listener.readPlanned();
    await day.playUntil('07:31');

    expect(planned.filter(line => line.endsWith('ended'))).toEqual(['07:30:00 Work ended']);
    expect(listener.readHeard()).toEqual([
      '07:00:00 Work',
      '07:00:01 Email',
      '07:10:00 Report',
      '07:20:00 Work ended',
    ]);
    day.close();
  });
});
