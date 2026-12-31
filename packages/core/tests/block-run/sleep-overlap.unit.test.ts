import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toTestBlock } from '../_fixtures/block/test-block';
import { CalendarDay, toCalendarRead, toEntries } from '../_fixtures/block-run/calendar-day';
import { toTimedEvent } from '../_fixtures/block-run/timed-events';
import { toRoutine, toTask } from '../_fixtures/routine-editor/ready-routine-editor';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('a block with an event that overlaps with "Sleep" from 23:00 to 07:00', () => {
  it('starts at 07:00 with 30 minutes left when its event is from 06:30 to 07:30', async () => {
    const shower = toTask('Shower', 2400);
    const routine = toRoutine('Morning routine', [shower]);
    const day = new CalendarDay({
      tasks: [shower],
      routines: [routine],
      blocks: [toTestBlock('Morning', { entries: toEntries([routine]) })],
      calendarRead: toCalendarRead([
        toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00']),
        toTimedEvent('morning', 'Morning', ['2026-12-29T06:30', '2026-12-29T07:30']),
      ]),
    });
    await day.openAt('22:00');
    const listener = day.listen();
    await day.playUntil('2026-12-29T06:59');
    const duringSleep = [day.now, ...listener.readHeard()];

    await day.playUntil('2026-12-29T07:00');
    const atWaking = [day.now, day.message];
    await day.playUntil('2026-12-29T07:30');

    expect(duringSleep).toEqual(['nothing runs']);
    expect(atWaking).toEqual([
      'Morning: Shower, running',
      expect.objectContaining({ type: 'overbooked', overMinutes: 10 }),
    ]);
    expect(day.now).toBe('nothing runs');
    expect(day.readStep('Shower')).toMatchObject({ status: 'interrupted' });
    day.close();
  });

  it('does not start when its event is over at 06:45', async () => {
    const shower = toTask('Shower', 600);
    const routine = toRoutine('Morning routine', [shower]);
    const day = new CalendarDay({
      tasks: [shower],
      routines: [routine],
      blocks: [toTestBlock('Morning', { entries: toEntries([routine]) })],
      calendarRead: toCalendarRead([
        toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00']),
        toTimedEvent('morning', 'Morning', ['2026-12-29T06:30', '2026-12-29T06:45']),
      ]),
    });
    await day.openAt('22:00');

    await day.playUntil('2026-12-29T07:30');

    expect(day.starts.map(start => 'blockName' in start && start.blockName)).toEqual(['Sleep']);
    expect(day.readStep('Shower')).toMatchObject({ status: 'ready' });
    day.close();
  });

  it('pauses at 23:00 and ends at 23:30 when its event is from 22:00 to 23:30', async () => {
    const read = toTask('Read', 5400);
    const routine = toRoutine('Evening routine', [read]);
    const day = new CalendarDay({
      tasks: [read],
      routines: [routine],
      blocks: [toTestBlock('Evening', { entries: toEntries([routine]) })],
      calendarRead: toCalendarRead([
        toTimedEvent('evening', 'Evening', ['22:00', '23:30']),
        toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00']),
      ]),
    });
    await day.openAt('22:00');
    await day.playUntil('23:00');
    const atSleep = day.now;

    await day.playUntil('23:30');

    expect(atSleep).toBe('Evening: Read, paused');
    expect(day.now).toBe('nothing runs');
    day.close();
  });

  it('starts at once when you rename "Sleep" to "Morning" at 03:00', async () => {
    const shower = toTask('Shower', 1800);
    const routine = toRoutine('Morning routine', [shower]);
    const day = new CalendarDay({
      tasks: [shower],
      routines: [routine],
      blocks: [toTestBlock('Morning', { entries: toEntries([routine]) })],
      calendarRead: toCalendarRead([toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00'])]),
    });
    await day.openAt('22:00');
    await day.playUntil('2026-12-29T03:00');

    await day.changeEvents([toTimedEvent('sleep', 'Morning', ['23:00', '2026-12-29T07:00'])]);

    expect(day.now).toBe('Morning: Shower, running');
    day.close();
  });

  it('pauses and does not end when Sleep moves over the running block', async () => {
    const shower = toTask('Shower', 1800);
    const routine = toRoutine('Morning routine', [shower]);
    const morning = toTimedEvent('morning', 'Morning', ['2026-12-29T06:30', '2026-12-29T07:30']);
    const day = new CalendarDay({
      tasks: [shower],
      routines: [routine],
      blocks: [toTestBlock('Morning', { entries: toEntries([routine]) })],
      calendarRead: toCalendarRead([
        toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00']),
        morning,
      ]),
    });
    await day.openAt('22:00');
    await day.playUntil('2026-12-29T07:10');

    await day.changeEvents([
      toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T08:00']),
      morning,
    ]);

    expect(day.now).toBe('Morning: Shower, paused');
    day.close();
  });
});

describe('the warning about "Strech", which no block matches', () => {
  it('waits until 07:00 when the event starts at 06:45', async () => {
    const day = new CalendarDay({
      calendarRead: toCalendarRead([
        toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00']),
        toTimedEvent('strech', 'Strech', ['2026-12-29T06:45', '2026-12-29T07:15']),
      ]),
    });
    await day.openAt('22:00');
    await day.playUntil('2026-12-29T06:59');
    const duringSleep = day.message;

    await day.playUntil('2026-12-29T07:00');

    expect(duringSleep).toBeNull();
    expect(day.message).toMatchObject({ type: 'unmatched', title: 'Strech' });
    day.close();
  });

  it('never shows when the event is from 03:00 to 03:30', async () => {
    const day = new CalendarDay({
      calendarRead: toCalendarRead([
        toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00']),
        toTimedEvent('strech', 'Strech', ['2026-12-29T03:00', '2026-12-29T03:30']),
      ]),
    });
    await day.openAt('22:00');
    await day.playUntil('2026-12-29T03:10');
    const duringEvent = day.message;

    await day.playUntil('2026-12-29T07:01');

    expect(duringEvent).toBeNull();
    expect(day.message).toBeNull();
    day.close();
  });
});
