import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CalendarDay, toCalendarRead } from '../_fixtures/block-run/calendar-day';
import { toTimedEvent } from '../_fixtures/block-run/timed-events';
import { toRoutine, toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import { toStepTask } from '../_fixtures/routine-run/background-run';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the end of a routine during "Sleep" from 23:00 to 07:00', () => {
  it('is silent when a background step ends last, before a step that you played', async () => {
    const wash = toStepTask('Laundry', [['Wash', 200, 'background']]);
    const read = toTask('Read', 600);
    const evening = toRoutine('Evening', [wash, read]);
    const day = new CalendarDay({
      tasks: [wash, read],
      routines: [evening],
      calendarRead: toCalendarRead([toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00'])]),
    });
    await day.openAt('22:40');
    const listener = day.listen();
    await day.startRoutine(evening.id);

    await day.playUntil('2026-12-29T07:10');

    expect(listener.readHeard().filter(line => /^(23|0\d):/.test(line))).toEqual([]);
    expect(day.now).toBe('nothing runs');
    day.close();
  });

  it('is silent for a routine inside the routine that still waits', async () => {
    const wash = toStepTask('Laundry', [['Wash', 200, 'background']]);
    const dishes = toStepTask('Dishes', [['Rinse', 400, 'background']]);
    const read = toTask('Read', 600);
    const chores = toRoutine('Chores', [wash]);
    const evening = toRoutine('Evening', [chores, dishes, read]);
    const day = new CalendarDay({
      tasks: [wash, dishes, read],
      routines: [chores, evening],
      calendarRead: toCalendarRead([toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00'])]),
    });
    await day.openAt('22:40');
    const listener = day.listen();
    await day.startRoutine(evening.id);

    await day.playUntil('2026-12-29T07:10');

    expect(listener.readHeard().filter(line => /^(23|0\d):/.test(line))).toEqual([]);
    expect(day.now).toBe('nothing runs');
    day.close();
  });

  it('stays unheard when you delete the event at 05:00', async () => {
    const wash = toStepTask('Laundry', [['Wash', 200, 'background']]);
    const evening = toRoutine('Evening', [wash]);
    const day = new CalendarDay({
      tasks: [wash],
      routines: [evening],
      calendarRead: toCalendarRead([toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00'])]),
    });
    await day.openAt('22:40');
    const listener = day.listen();
    await day.startRoutine(evening.id);
    await day.playUntil('2026-12-29T05:00');

    await day.changeEvents([]);
    await day.playUntil('2026-12-29T05:10');

    expect(listener.readHeard().filter(line => line.startsWith('0'))).toEqual([]);
    day.close();
  });
});

describe('a task that waits to return during "Sleep" from 23:00 to 07:00', () => {
  it('waits until 07:00 when you press Done on another background step at 03:00', async () => {
    const laundry = toStepTask('Laundry', [
      ['Wash', 200, 'background'],
      ['Load dryer', 5],
    ]);
    const dishes = toStepTask('Dishes', [
      ['Rinse', 480, 'background'],
      ['Put away', 5],
    ]);
    const day = new CalendarDay({
      tasks: [laundry, dishes],
      calendarRead: toCalendarRead([toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00'])]),
    });
    await day.openAt('22:40');
    for (const task of [laundry, dishes]) {
      const source = { type: 'task', id: task.id } as const;
      await day.send({ type: 'runRequested', source, runId: crypto.randomUUID() });
    }
    const listener = day.listen();
    await day.playUntil('2026-12-29T03:00');

    const [rinse] = day.state.background.filter(({ origin }) => origin.source.id === dishes.id);
    await day.send({ type: 'backgroundDone', id: rinse?.id ?? '', stepIndex: 0 });
    await day.playUntil('2026-12-29T03:01');

    expect(day.now).toBe('Dishes: Dishes, running');
    expect(listener.readHeard().filter(line => line.includes('Laundry'))).toEqual([]);
    day.close();
  });

  it('waits until 07:00 when it ended at 22:58 and you stop the running routine at 23:05', async () => {
    const laundry = toStepTask('Laundry', [
      ['Wash', 18, 'background'],
      ['Load dryer', 5],
    ]);
    const read = toTask('Read', 3600);
    const reading = toRoutine('Reading', [read]);
    const day = new CalendarDay({
      tasks: [laundry, read],
      routines: [reading],
      calendarRead: toCalendarRead([toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00'])]),
    });
    await day.openAt('22:40');
    const source = { type: 'task', id: laundry.id } as const;
    await day.send({ type: 'runRequested', source, runId: crypto.randomUUID() });
    await day.startRoutine(reading.id);
    const listener = day.listen();
    await day.playUntil('23:05');

    await day.send({ type: 'stopConfirmed' });
    await day.playUntil('2026-12-29T06:59');
    const duringSleep = listener.readHeard().filter(line => /^(23|0\d):/.test(line));
    await day.playUntil('2026-12-29T07:01');

    expect(duringSleep).toEqual([]);
    expect(day.now).toBe('Laundry: Laundry, running');
    day.close();
  });
});
