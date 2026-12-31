import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CalendarDay, toCalendarRead } from '../_fixtures/block-run/calendar-day';
import { toTimedEvent } from '../_fixtures/block-run/timed-events';
import { toRoutine, toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import { listRunStopNotes } from '../../src/routine-run/run-stop-note.helpers';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the built-in Sleep block', () => {
  it('starts with no warning for "Sleep", "sleep", and " SLEEP ", and nothing runs', async () => {
    const seen = [];

    for (const title of ['Sleep', 'sleep', ' SLEEP ']) {
      const events = [toTimedEvent('sleep', title, ['23:00', '2026-12-29T07:00'])];
      const day = new CalendarDay({ calendarRead: toCalendarRead(events) });
      await day.openAt('22:59');
      await day.playUntil('23:01');
      seen.push([day.now, day.message, day.starts.length]);
      day.close();
    }

    expect(seen).toEqual([
      ['nothing runs', null, 1],
      ['nothing runs', null, 1],
      ['nothing runs', null, 1],
    ]);
  });

  it('does not start with an all-day event named "Sleep"', async () => {
    const read = toTask('Read', 3600);
    const evening = toRoutine('Evening', [read]);
    const allDay = {
      kind: 'allDay' as const,
      googleEventId: 'sleep',
      title: 'Sleep',
      startDate: '2026-12-28',
      endDate: '2026-12-29',
    };
    const day = new CalendarDay({
      tasks: [read],
      routines: [evening],
      calendarRead: toCalendarRead([allDay]),
    });
    await day.openAt('12:00');
    await day.startRoutine(evening.id);

    await day.playUntil('12:30');

    expect(day.now).toBe('Evening: Read, running');
    expect(day.starts).toHaveLength(1);
    day.close();
  });

  it('pauses the run at 23:00 with 40 of 60 minutes played, and it stays paused after 07:00', async () => {
    const read = toTask('Read', 3600);
    const evening = toRoutine('Evening', [read]);
    const day = new CalendarDay({
      tasks: [read],
      routines: [evening],
      calendarRead: toCalendarRead([toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00'])]),
    });
    await day.openAt('22:20');
    await day.startRoutine(evening.id);

    await day.playUntil('23:00');
    const atSleep = [day.now, (day.state.currentEndsAt - (day.state.pausedAt ?? 0)) / 60_000];
    await day.playUntil('2026-12-29T07:10');

    expect(atSleep).toEqual(['Evening: Read, paused', 20]);
    expect(day.now).toBe('Evening: Read, paused');
    day.close();
  });

  it('pauses the next step when a step ends exactly at 23:00', async () => {
    const [read, stretch] = [toTask('Read', 1800), toTask('Stretch', 1800)];
    const evening = toRoutine('Evening', [read, stretch]);
    const day = new CalendarDay({
      tasks: [read, stretch],
      routines: [evening],
      calendarRead: toCalendarRead([toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00'])]),
    });
    await day.openAt('22:30');
    await day.startRoutine(evening.id);

    await day.playUntil('23:01');

    expect(day.now).toBe('Evening: Stretch, paused');
    day.close();
  });

  it('is silent about a step that waits for Done when Sleep starts', async () => {
    const read = toTask('Read', 600);
    const steps = read.steps.map(step => ({ ...step, waitForDone: true })) as typeof read.steps;
    const task = { ...read, steps };
    const evening = toRoutine('Evening', [task]);
    const day = new CalendarDay({
      tasks: [task],
      routines: [evening],
      calendarRead: toCalendarRead([toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00'])]),
    });
    await day.openAt('22:40');
    await day.startRoutine(evening.id);
    const listener = day.listen();
    await day.playUntil('22:59');
    const isOvertimeBefore = day.state.isOvertime;

    await day.playUntil('2026-12-29T07:10');

    expect(isOvertimeBefore).toBe(true);
    expect(day.now).toBe('Evening: Read, paused');
    expect(listener.readHeard().filter(line => /^(23|0\d):/.test(line))).toEqual([]);
    day.close();
  });

  it('keeps a run paused that you paused at 22:50 for 30 minutes', async () => {
    const read = toTask('Read', 3600);
    const evening = toRoutine('Evening', [read]);
    const day = new CalendarDay({
      tasks: [read],
      routines: [evening],
      calendarRead: toCalendarRead([toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00'])]),
    });
    await day.openAt('22:40');
    await day.startRoutine(evening.id);
    await day.playUntil('22:50');
    await day.send({ type: 'paused', lengthSeconds: 1800 });

    await day.playUntil('23:21');

    expect(day.now).toBe('Evening: Read, paused');
    expect(day.state.pauseSeconds).toBeNull();
    day.close();
  });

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

  it('pauses the run again at 07:10 when the end moves from 07:00 to 08:00', async () => {
    const read = toTask('Read', 3600);
    const morning = toRoutine('Morning', [read]);
    const day = new CalendarDay({
      tasks: [read],
      routines: [morning],
      calendarRead: toCalendarRead([toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00'])]),
    });
    await day.openAt('22:40');
    await day.playUntil('2026-12-29T07:05');
    await day.startRoutine(morning.id);
    await day.playUntil('2026-12-29T07:10');
    const before = day.now;

    await day.changeEvents([toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T08:00'])]);

    expect(before).toBe('Morning: Read, running');
    expect(day.now).toBe('Morning: Read, paused');
    expect(day.starts.map(start => 'isRestart' in start && start.isRestart)).toEqual([
      false,
      false,
      true,
    ]);
    day.close();
  });

  it('is the next block before it starts, so the line can name it', async () => {
    const read = toTask('Read', 900);
    const evening = toRoutine('Evening', [read]);
    const day = new CalendarDay({
      tasks: [read],
      routines: [evening],
      calendarRead: toCalendarRead([toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00'])]),
    });
    await day.openAt('22:47');
    await day.startRoutine(evening.id);

    expect(listRunStopNotes(day.state, Date.now())).toEqual([
      { blockName: 'Sleep', stopText: 'starts in 13 min,', needText: 'this needs 15 min' },
    ]);
    day.close();
  });
});
