import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CalendarDay, toCalendarRead } from '../_fixtures/block-run/calendar-day';
import { toTimedEvent } from '../_fixtures/block-run/timed-events';
import { toRoutine, toTask } from '../_fixtures/routine-editor/ready-routine-editor';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('a routine that you play during "Sleep" from 23:00 to 07:00', () => {
  it('does not pause a run again that you resume at 03:00, also after a new calendar read', async () => {
    const read = toTask('Read', 7200);
    const evening = toRoutine('Evening', [read]);
    const events = [toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00'])];
    const day = new CalendarDay({
      tasks: [read],
      routines: [evening],
      calendarRead: toCalendarRead(events),
    });
    await day.openAt('22:40');
    await day.startRoutine(evening.id);
    await day.playUntil('2026-12-29T03:00');

    await day.send({ type: 'resumed' });
    await day.playUntil('2026-12-29T03:10');
    await day.changeEvents(events);

    expect(day.now).toBe('Evening: Read, running');
    day.close();
  });

  it('does not pause a run that you resume at 01:00 when a second Sleep starts at 02:00', async () => {
    const read = toTask('Read', 7200);
    const evening = toRoutine('Evening', [read]);
    const day = new CalendarDay({
      tasks: [read],
      routines: [evening],
      calendarRead: toCalendarRead([
        toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00']),
        toTimedEvent('second', 'Sleep', ['2026-12-29T02:00', '2026-12-29T08:00']),
      ]),
    });
    await day.openAt('22:40');
    await day.startRoutine(evening.id);
    await day.playUntil('2026-12-29T01:00');

    await day.send({ type: 'resumed' });
    await day.playUntil('2026-12-29T02:01');

    expect(day.now).toBe('Evening: Read, running');
    day.close();
  });

  it('does not pause a routine from 03:00 when another event takes the place of Sleep', async () => {
    const read = toTask('Read', 3600);
    const night = toRoutine('Night', [read]);
    const day = new CalendarDay({
      tasks: [read],
      routines: [night],
      calendarRead: toCalendarRead([toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00'])]),
    });
    await day.openAt('22:40');
    await day.playUntil('2026-12-29T03:00');
    await day.startRoutine(night.id);
    await day.playUntil('2026-12-29T03:10');

    await day.changeEvents([toTimedEvent('new', 'Sleep', ['23:00', '2026-12-29T07:00'])]);

    expect(day.now).toBe('Night: Read, running');
    day.close();
  });

  it('plays a routine that you start at 03:00, and is silent again when it is done', async () => {
    const read = toTask('Read', 600);
    const night = toRoutine('Night', [read]);
    const day = new CalendarDay({
      tasks: [read],
      routines: [night],
      calendarRead: toCalendarRead([toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00'])]),
    });
    await day.openAt('22:40');
    const listener = day.listen();
    await day.playUntil('2026-12-29T03:00');

    await day.startRoutine(night.id);
    await day.playUntil('2026-12-29T06:59');

    expect(listener.readHeard()).toEqual([
      '03:00:00 Night',
      '03:00:01 Do it',
      '03:10:00 Night complete',
    ]);
    expect(day.now).toBe('nothing runs');
    day.close();
  });
});
