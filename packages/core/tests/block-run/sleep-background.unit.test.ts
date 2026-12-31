import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CalendarDay, toCalendarRead } from '../_fixtures/block-run/calendar-day';
import { toTimedEvent } from '../_fixtures/block-run/timed-events';
import { toRoutine, toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import { endByHand, toStepTask } from '../_fixtures/routine-run/background-run';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('a background step that ends during "Sleep" from 23:00 to 07:00', () => {
  it('stays silent at 02:00 with nothing running, and "Laundry" returns at 07:00', async () => {
    const laundry = toStepTask('Laundry', [
      ['Wash', 200, 'background'],
      ['Load dryer', 5],
    ]);
    const day = new CalendarDay({
      tasks: [laundry],
      calendarRead: toCalendarRead([toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00'])]),
    });
    await day.openAt('22:40');
    const source = { type: 'task', id: laundry.id } as const;
    await day.send({ type: 'runRequested', source, runId: crypto.randomUUID() });
    const listener = day.listen();
    await day.playUntil('2026-12-29T06:59');
    const duringSleep = [day.now, ...listener.readHeard()];

    await day.playUntil('2026-12-29T07:01');

    expect(duringSleep).not.toContain('02:00:00 Resuming Laundry');
    expect(duringSleep.filter(line => /^0[0-6]:/.test(line))).toEqual([]);
    expect(day.now).toBe('Laundry: Laundry, running');
    expect(listener.readHeard()).toContain('07:00:00 Resuming Laundry');
    expect((day.state.currentEndsAt - Date.now()) / 60_000).toBe(4);
    day.close();
  });

  it('starts the next step at 07:00 of a routine that waited for it', async () => {
    const laundry = toStepTask('Laundry', [
      ['Wash', 200, 'background'],
      ['Load dryer', 5],
    ]);
    const read = toTask('Read', 600);
    const evening = toRoutine('Evening', [laundry, read]);
    const day = new CalendarDay({
      tasks: [laundry, read],
      routines: [evening],
      calendarRead: toCalendarRead([toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00'])]),
    });
    await day.openAt('22:40');
    await day.startRoutine(evening.id);
    await day.playUntil('2026-12-29T06:59');
    const duringSleep = day.now;

    await day.playUntil('2026-12-29T07:01');

    expect(duringSleep).toBe('Evening: nothing, waiting');
    expect(day.now).toBe('Evening: Laundry, running');
    day.close();
  });

  it('comes after the step of a paused routine, which you resume at 07:10', async () => {
    const laundry = toStepTask('Laundry', [
      ['Wash', 200, 'background'],
      ['Load dryer', 5],
    ]);
    const read = toTask('Read', 3600);
    const evening = toRoutine('Evening', [laundry, read]);
    const day = new CalendarDay({
      tasks: [laundry, read],
      routines: [evening],
      calendarRead: toCalendarRead([toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00'])]),
    });
    await day.openAt('22:40');
    await day.startRoutine(evening.id);
    await day.playUntil('2026-12-29T07:10');
    const beforeResume = day.now;

    await day.send({ type: 'resumed' });
    await day.playUntil('2026-12-29T07:51');

    expect(beforeResume).toBe('Evening: Read, paused');
    expect(day.now).toBe('Evening: Laundry, running');
    day.close();
  });

  it('is saved as done at 02:00 without a sound when it was the last step', async () => {
    const wash = toStepTask('Laundry', [['Wash', 200, 'background']]);
    const evening = toRoutine('Evening', [wash]);
    const day = new CalendarDay({
      tasks: [wash],
      routines: [evening],
      calendarRead: toCalendarRead([toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00'])]),
    });
    await day.openAt('22:40');
    await day.startRoutine(evening.id);
    const listener = day.listen();

    await day.playUntil('2026-12-29T02:01');
    const stepAfterEnd = day.readStep('Laundry');
    await day.playUntil('2026-12-29T07:01');

    expect(stepAfterEnd).toMatchObject({ status: 'done' });
    expect(listener.readHeard().filter(line => line.startsWith('0'))).toEqual([]);
    day.close();
  });

  it('is silent when each loop of "Soak" starts', async () => {
    const curtains = toStepTask('Curtains', [
      ['Soak', 30, 'background'],
      ['Rinse', 5],
    ]);
    const steps = curtains.steps.map(step =>
      step.title === 'Soak' ? { ...step, loopCount: 3 } : step
    ) as typeof curtains.steps;
    const day = new CalendarDay({
      tasks: [{ ...curtains, steps }],
      calendarRead: toCalendarRead([toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00'])]),
    });
    await day.openAt('22:20');
    const source = { type: 'task', id: curtains.id } as const;
    await day.send({ type: 'runRequested', source, runId: crypto.randomUUID() });
    const listener = day.listen();

    await day.playUntil('2026-12-29T06:59');

    expect(listener.readHeard().filter(line => line.includes('Soak'))).toEqual([
      expect.stringMatching(/^22:20/),
      expect.stringMatching(/^22:50/),
    ]);
    day.close();
  });

  it('returns at 07:00 when it belongs to a routine that you started at 03:00', async () => {
    const laundry = toStepTask('Laundry', [
      ['Wash', 30, 'background'],
      ['Load dryer', 5],
    ]);
    const night = toRoutine('Night', [laundry]);
    const day = new CalendarDay({
      tasks: [laundry],
      routines: [night],
      calendarRead: toCalendarRead([toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00'])]),
    });
    await day.openAt('22:40');
    await day.playUntil('2026-12-29T03:00');
    await day.startRoutine(night.id);
    await day.playUntil('2026-12-29T06:59');
    const duringSleep = day.now;

    await day.playUntil('2026-12-29T07:01');

    expect(duringSleep).toBe('Night: nothing, waiting');
    expect(day.now).toBe('Night: Laundry, running');
    day.close();
  });

  it('starts the next step at once when you press Done on it at 03:00', async () => {
    const laundry = toStepTask('Laundry', [
      ['Wash', 480, 'background'],
      ['Load dryer', 5],
    ]);
    const evening = toRoutine('Evening', [laundry]);
    const day = new CalendarDay({
      tasks: [laundry],
      routines: [evening],
      calendarRead: toCalendarRead([toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00'])]),
    });
    await day.openAt('22:40');
    await day.startRoutine(evening.id);
    await day.playUntil('2026-12-29T03:00');

    endByHand(day.requireActor(), 'backgroundDone');
    await day.playUntil('2026-12-29T03:01');

    expect(day.now).toBe('Evening: Laundry, running');
    expect((day.state.currentEndsAt - Date.now()) / 60_000).toBe(4);
    day.close();
  });

  it('returns at 06:00 when you move the end of Sleep to 06:00', async () => {
    const laundry = toStepTask('Laundry', [
      ['Wash', 200, 'background'],
      ['Load dryer', 5],
    ]);
    const day = new CalendarDay({
      tasks: [laundry],
      calendarRead: toCalendarRead([toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00'])]),
    });
    await day.openAt('22:40');
    const source = { type: 'task', id: laundry.id } as const;
    await day.send({ type: 'runRequested', source, runId: crypto.randomUUID() });
    await day.playUntil('2026-12-29T05:00');
    await day.changeEvents([toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T06:00'])]);
    const before = day.state.phase;

    await day.playUntil('2026-12-29T06:01');

    expect(before).toBe('waiting');
    expect(day.now).toBe('Laundry: Laundry, running');
    day.close();
  });

  it('returns at once with its whole time when you delete the event at 05:00', async () => {
    const laundry = toStepTask('Laundry', [
      ['Wash', 200, 'background'],
      ['Load dryer', 5],
    ]);
    const day = new CalendarDay({
      tasks: [laundry],
      calendarRead: toCalendarRead([toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00'])]),
    });
    await day.openAt('22:40');
    const source = { type: 'task', id: laundry.id } as const;
    await day.send({ type: 'runRequested', source, runId: crypto.randomUUID() });
    await day.playUntil('2026-12-29T05:00');

    await day.changeEvents([]);

    expect(day.now).toBe('Laundry: Laundry, running');
    expect((day.state.currentEndsAt - Date.now()) / 60_000).toBe(5);
    day.close();
  });
});
