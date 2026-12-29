import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toTestBlock } from '../_fixtures/block/test-block';
import {
  CalendarDay,
  toCalendarRead,
  toEntries,
  toViewOf,
} from '../_fixtures/block-run/calendar-day';
import { toTimedEvent } from '../_fixtures/block-run/timed-events';
import { toRoutine, toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import { waitingForDone } from '../_fixtures/routine-run/routine-run';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the look-ahead of a run', () => {
  it('does not start "Stretch" at 07:17, because it would end after the buffer', async () => {
    const tasks = [toTask('Shower', 1020), toTask('Stretch', 600), toTask('Vitamins', 600)];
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
    const waiting = [day.now, day.stepsAhead];
    await day.playUntil('07:30');

    expect(waiting).toEqual(['Morning: Stretch, notFitting', ['Stretch', 'Vitamins']]);
    expect(day.now).toBe('nothing runs');
    expect(day.readStep('Stretch')).toMatchObject({ status: 'ready' });
    expect(day.ends.flatMap(({ stepRuns }) => stepRuns)).toMatchObject([{ outcome: 'done' }]);
    day.close();
  });

  it('starts a shorter step after you skip the step that does not fit', async () => {
    const tasks = [toTask('Shower', 1020), toTask('Stretch', 900), toTask('Vitamins', 120)];
    const routine = toRoutine('Morning routine', tasks);
    const day = new CalendarDay({
      tasks,
      routines: [routine],
      blocks: [toTestBlock('Morning', { entries: toEntries([routine]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '07:30'])]),
    });
    await day.openAt('07:00');
    await day.playUntil('07:18');
    const before = day.now;

    await day.send({ type: 'stepSkipped' });

    expect(before).toBe('Morning: Stretch, notFitting');
    expect(day.now).toBe('Morning: Vitamins, running');
    expect((day.state.currentEndsAt - Date.now()) / 60_000).toBe(2);
    day.close();
  });

  it('starts the waiting step when its event gets longer', async () => {
    const tasks = [toTask('Shower', 1020), toTask('Stretch', 900)];
    const routine = toRoutine('Morning routine', tasks);
    const day = new CalendarDay({
      tasks,
      routines: [routine],
      blocks: [toTestBlock('Morning', { entries: toEntries([routine]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '07:30'])]),
    });
    await day.openAt('07:00');
    await day.playUntil('07:20');

    await day.changeEvents([toTimedEvent('event', 'Morning', ['07:00', '07:50'])]);

    expect(day.now).toBe('Morning: Stretch, running');
    expect((day.state.currentEndsAt - Date.now()) / 60_000).toBe(15);
    day.close();
  });

  it('starts "Grocery run" anyway as the first step, and interrupts it after 20 minutes', async () => {
    const grocery = toTask('Grocery run', 2400);
    const errands = toViewOf('Errands', ['Grocery']);
    const day = new CalendarDay({
      tasks: [grocery],
      taskViews: [errands],
      blocks: [toTestBlock('Errands', { entries: toEntries([errands]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Errands', ['10:00', '10:20'])]),
    });

    await day.openAt('10:00');
    const atStart = day.now;
    await day.playUntil('10:20');

    expect(atStart).toBe('Errands: Grocery run, running');
    expect(day.readStep('Grocery run')).toMatchObject({
      status: 'interrupted',
      elapsedSeconds: 1200,
    });
    day.close();
  });

  it('keeps "Pack gym bag" going past the buffer, and starts nothing else after it', async () => {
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
    expect(day.now).toBe('Morning: Vitamins, notFitting');
    day.close();
  });

  it('holds "Load washer" of your own run before Morning, pauses it, and starts it when you resume', async () => {
    const tasks = [
      toTask('Gather clothes', 300),
      toTask('Load washer', 480),
      toTask('Shower', 600),
    ];
    const laundry = toRoutine('Laundry', tasks.slice(0, 2));
    const morning = toRoutine('Morning routine', tasks.slice(2));
    const day = new CalendarDay({
      tasks,
      routines: [laundry, morning],
      blocks: [toTestBlock('Morning', { entries: toEntries([morning]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '07:30'])]),
    });
    await day.openAt('06:50');
    await day.startRoutine(laundry.id);
    await day.playUntil('06:56');
    const beforeMorning = day.now;

    await day.playUntil('07:00');
    const atMorning = [day.now, ...day.waitingNames];
    await day.playUntil('07:31');
    const afterMorning = day.now;
    await day.send({ type: 'resumed' });

    expect(beforeMorning).toBe('Laundry: Load washer, notFitting');
    expect(atMorning).toEqual(['Morning: Shower, running', 'Laundry']);
    expect(afterMorning).toBe('Laundry: Load washer, paused');
    expect(day.now).toBe('Laundry: Load washer, running');
    expect((day.state.currentEndsAt - Date.now()) / 60_000).toBe(8);
    day.close();
  });
});
