import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { listRunStopNotes, toStepTimeLeft } from '../../src/routine-run/routine-run';
import { toTestBlock } from '../_fixtures/block/test-block';
import { CalendarDay, toCalendarRead, toEntries } from '../_fixtures/block-run/calendar-day';
import { toTimedEvent } from '../_fixtures/block-run/timed-events';
import { toRoutine, toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import { waitingForDone } from '../_fixtures/routine-run/routine-run';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('a step that would run into the buffer of its block', () => {
  it('does not start "Stretch" at 07:17, because it would end in the buffer, and it stays due', async () => {
    const tasks = [toTask('Shower', 1020), toTask('Stretch', 600), toTask('Vitamins', 120)];
    const routine = toRoutine('Morning routine', tasks);
    const entries = toEntries([routine]);
    const day = new CalendarDay({
      tasks,
      routines: [routine],
      blocks: [toTestBlock('Morning', { bufferMinutes: 5, entries })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '07:30'])]),
    });
    await day.openAt('07:00');

    await day.playUntil('07:17');
    const waiting = [day.now, ...listRunStopNotes(day.state, Date.now())];
    await day.playUntil('07:20');
    const timeLeft = toStepTimeLeft(day.state, Date.now()) / 60_000;
    await day.playUntil('07:30');

    expect(waiting).toEqual([
      'Morning: Stretch, held',
      {
        blockName: 'Morning',
        stopText: 'ends in 13 min,',
        needText: 'with a buffer of 5 min, this needs 10 min',
      },
    ]);
    expect(timeLeft).toBe(10);
    expect(day.now).toBe('nothing runs');
    expect(day.readStep('Stretch')).toMatchObject({ status: 'ready' });
    day.close();
  });

  it('starts "Stretch" with its 10 minutes when you press Start, and interrupts it when the block ends', async () => {
    const tasks = [toTask('Shower', 1020), toTask('Stretch', 600), toTask('Vitamins', 120)];
    const routine = toRoutine('Morning routine', tasks);
    const entries = toEntries([routine]);
    const day = new CalendarDay({
      tasks,
      routines: [routine],
      blocks: [toTestBlock('Morning', { bufferMinutes: 5, entries })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '07:30'])]),
    });
    await day.openAt('07:00');
    await day.playUntil('07:22');

    await day.send({ type: 'stepStartConfirmed' });
    const started = [day.now, (day.state.currentEndsAt - Date.now()) / 60_000];
    await day.playUntil('07:30');

    expect(started).toEqual(['Morning: Stretch, running', 10]);
    expect(day.now).toBe('nothing runs');
    expect(day.readStep('Stretch')).toMatchObject({ status: 'interrupted', elapsedSeconds: 480 });
    day.close();
  });

  it('starts "Vitamins" of 2 minutes when you skip or finish the "Stretch" that waits', async () => {
    for (const type of ['stepSkipped', 'doneConfirmed'] as const) {
      const tasks = [toTask('Shower', 1020), toTask('Stretch', 600), toTask('Vitamins', 120)];
      const routine = toRoutine('Morning routine', tasks);
      const entries = toEntries([routine]);
      const day = new CalendarDay({
        tasks,
        routines: [routine],
        blocks: [toTestBlock('Morning', { bufferMinutes: 5, entries })],
        calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '07:30'])]),
      });
      await day.openAt('07:00');
      await day.playUntil('07:18');

      await day.send({ type });

      expect(day.now).toBe('Morning: Vitamins, running');
      expect((day.state.currentEndsAt - Date.now()) / 60_000).toBe(2);
      day.close();
    }
  });

  it('still waits after a pause, and starts by itself with its 10 minutes when the event gets longer', async () => {
    const tasks = [toTask('Shower', 1020), toTask('Stretch', 600), toTask('Vitamins', 120)];
    const routine = toRoutine('Morning routine', tasks);
    const entries = toEntries([routine]);
    const day = new CalendarDay({
      tasks,
      routines: [routine],
      blocks: [toTestBlock('Morning', { bufferMinutes: 5, entries })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '07:30'])]),
    });
    await day.openAt('07:00');
    await day.playUntil('07:18');
    await day.send({ type: 'paused' });
    await day.playUntil('07:20');
    await day.send({ type: 'resumed' });
    const afterPause = day.now;

    await day.changeEvents([toTimedEvent('event', 'Morning', ['07:00', '07:50'])]);

    expect(afterPause).toBe('Morning: Stretch, held');
    expect(day.now).toBe('Morning: Stretch, running');
    expect((day.state.currentEndsAt - Date.now()) / 60_000).toBe(10);
    day.close();
  });

  it('keeps "Pack gym bag" going past the buffer, and does not start "Vitamins" after it', async () => {
    const tasks = [
      toTask('Shower', 900),
      waitingForDone(toTask('Pack gym bag', 300)),
      toTask('Vitamins', 60),
    ];
    const routine = toRoutine('Morning routine', tasks);
    const entries = toEntries([routine]);
    const day = new CalendarDay({
      tasks,
      routines: [routine],
      blocks: [toTestBlock('Morning', { bufferMinutes: 5, entries })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '07:30'])]),
    });
    await day.openAt('07:00');
    await day.playUntil('07:28');
    const inOvertime = [day.now, day.state.isOvertime];

    await day.send({ type: 'doneConfirmed' });

    expect(inOvertime).toEqual(['Morning: Pack gym bag, running', true]);
    expect(day.now).toBe('Morning: Vitamins, held');
    day.close();
  });
});
