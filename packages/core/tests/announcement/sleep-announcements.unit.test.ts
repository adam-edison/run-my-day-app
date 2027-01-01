import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toTaskWithSteps } from '../_fixtures/announcement/announced-run';
import { readDayTexts } from '../_fixtures/announcement/speech-order';
import { toTestBlock } from '../_fixtures/block/test-block';
import { CalendarDay, toCalendarRead, toEntries } from '../_fixtures/block-run/calendar-day';
import { toTimedEvent } from '../_fixtures/block-run/timed-events';
import { toRoutine } from '../_fixtures/routine-editor/ready-routine-editor';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the announcements around "Sleep" from 23:00 to 07:00', () => {
  it('say the free time before Sleep and after it, and nothing in between', async () => {
    const day = new CalendarDay(
      {
        calendarRead: toCalendarRead([
          toTimedEvent('call', 'Call', ['22:00', '22:30']),
          toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00']),
          toTimedEvent('work', 'Work', ['2026-12-29T08:00', '2026-12-29T09:00']),
        ]),
      },
      'UTC'
    );
    await day.openAt('22:10');
    const listener = day.listen({ announcesFreeTime: true });

    await day.playUntil('2026-12-29T07:10');

    expect(listener.readHeard()).toEqual([
      '22:30:00 Free time until 23:00, then Sleep',
      '07:00:00 Free time until 08:00, then Work',
    ]);
    day.close();
  });

  it('say no free time after a routine that you play during Sleep', async () => {
    const squats = toTaskWithSteps('Squats', [{ title: 'Squats', estimateSeconds: 300 }]);
    const routine = toRoutine('Workout', [squats]);
    const day = new CalendarDay(
      {
        tasks: [squats],
        routines: [routine],
        calendarRead: toCalendarRead([
          toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00']),
        ]),
      },
      'UTC'
    );
    await day.openAt('23:30');
    const listener = day.listen({ announcesFreeTime: true });
    await day.playUntil('2026-12-29T03:00');
    await day.startRoutine(routine.id);

    await day.playUntil('2026-12-29T06:59');

    expect(listener.readHeard()).toEqual([
      '03:00:00 Workout',
      '03:00:01 Squats',
      '03:05:00 Workout complete',
    ]);
    day.close();
  });

  it('say nothing when a paused block ends at 23:30', async () => {
    const read = toTaskWithSteps('Read', [{ title: 'Read', estimateSeconds: 7200 }]);
    const routine = toRoutine('Evening routine', [read]);
    const day = new CalendarDay(
      {
        tasks: [read],
        routines: [routine],
        blocks: [toTestBlock('Evening', { entries: toEntries([routine]) })],
        calendarRead: toCalendarRead([
          toTimedEvent('evening', 'Evening', ['22:00', '23:30']),
          toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00']),
        ]),
      },
      'UTC'
    );
    await day.openAt('21:59');
    const listener = day.listen({ announcesFreeTime: true });

    await day.playUntil('2026-12-29T06:59');

    expect(listener.readHeard()).toEqual([
      '22:00:00 Evening',
      '22:00:01 Evening is overbooked by 30 minutes',
      '22:00:03 Evening routine',
      '22:00:04 Read',
    ]);
    expect(day.now).toBe('nothing runs');
    day.close();
  });

  it('say the warning and the end of a block that you resume at 23:10', async () => {
    const read = toTaskWithSteps('Read', [{ title: 'Read', estimateSeconds: 7200 }]);
    const routine = toRoutine('Evening routine', [read]);
    const day = new CalendarDay(
      {
        tasks: [read],
        routines: [routine],
        blocks: [toTestBlock('Evening', { entries: toEntries([routine]) })],
        calendarRead: toCalendarRead([
          toTimedEvent('evening', 'Evening', ['22:00', '23:30']),
          toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00']),
        ]),
      },
      'UTC'
    );
    await day.openAt('21:59');
    const listener = day.listen({ announcesFreeTime: true });
    await day.playUntil('23:10');
    await day.send({ type: 'resumed' });

    await day.playUntil('2026-12-29T06:59');

    expect(listener.readHeard().slice(4)).toEqual([
      '23:25:00 Evening ends in 5 minutes',
      '23:30:00 Evening ended',
    ]);
    day.close();
  });

  it('say nothing at 23:00 when a block with work left ends just as Sleep starts', async () => {
    const read = toTaskWithSteps('Read', [{ title: 'Read', estimateSeconds: 7200 }]);
    const routine = toRoutine('Evening routine', [read]);
    const day = new CalendarDay(
      {
        tasks: [read],
        routines: [routine],
        blocks: [toTestBlock('Evening', { entries: toEntries([routine]) })],
        calendarRead: toCalendarRead([
          toTimedEvent('evening', 'Evening', ['22:00', '23:00']),
          toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00']),
        ]),
      },
      'UTC'
    );
    await day.openAt('21:59');
    const listener = day.listen({ announcesFreeTime: true });
    await day.playUntil('22:40');
    const planned = listener.readPlanned();

    await day.playUntil('2026-12-29T06:59');

    expect(planned.at(-1)).toBe('22:55:00 Evening ends in 5 minutes');
    expect(listener.readHeard().at(-1)).toBe('22:55:00 Evening ends in 5 minutes');
    day.close();
  });

  it('say nothing at 23:00 when the last step of a block ends just as Sleep starts', async () => {
    const read = toTaskWithSteps('Read', [{ title: 'Read', estimateSeconds: 3600 }]);
    const routine = toRoutine('Evening routine', [read]);
    const day = new CalendarDay(
      {
        tasks: [read],
        routines: [routine],
        blocks: [toTestBlock('Evening', { entries: toEntries([routine]) })],
        calendarRead: toCalendarRead([
          toTimedEvent('evening', 'Evening', ['22:00', '23:00']),
          toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00']),
        ]),
      },
      'UTC'
    );
    await day.openAt('21:59');
    const listener = day.listen({ announcesFreeTime: true });

    await day.playUntil('2026-12-29T06:59');

    expect(listener.readHeard().at(-1)).toBe('22:55:00 Evening ends in 5 minutes');
    expect(day.now).toBe('nothing runs');
    day.close();
  });

  it('say the name of a block with nothing to run at 07:00, and then the free time', async () => {
    const day = new CalendarDay(
      {
        blocks: [toTestBlock('Morning')],
        calendarRead: toCalendarRead([
          toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00']),
          toTimedEvent('morning', 'Morning', ['2026-12-29T06:30', '2026-12-29T07:30']),
        ]),
      },
      'UTC'
    );
    await day.openAt('22:50');
    const listener = day.listen({ announcesFreeTime: true });

    await day.playUntil('2026-12-29T07:10');

    expect(listener.readHeard()).toEqual([
      '07:00:00 Morning',
      '07:00:01 Free time for the rest of the day',
    ]);
    day.close();
  });

  it('are prepared without the name of Sleep alone, because the app never says it', async () => {
    const day = new CalendarDay(
      {
        calendarRead: toCalendarRead([
          toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00']),
        ]),
      },
      'UTC'
    );
    await day.openAt('22:00');

    const texts = readDayTexts(day, { announcesFreeTime: true });

    expect(texts).toContain('Free time until 23:00, then Sleep');
    expect(texts).not.toContain('Sleep');
    day.close();
  });
});
