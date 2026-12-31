import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { listRunStopNotes } from '../../src/routine-run/routine-run';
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
  it('starts "Stretch" of 15 minutes at 07:17 with the line about the end, and the next step after Done', async () => {
    const tasks = [toTask('Shower', 1020), toTask('Stretch', 900), toTask('Vitamins', 120)];
    const routine = toRoutine('Morning routine', tasks);
    const day = new CalendarDay({
      tasks,
      routines: [routine],
      blocks: [toTestBlock('Morning', { entries: toEntries([routine]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '07:30'])]),
    });
    await day.openAt('07:00');

    await day.playUntil('07:17');
    const atStart = [day.now, ...listRunStopNotes(day.state, Date.now())];
    await day.playUntil('07:25');
    await day.send({ type: 'doneConfirmed' });

    expect(atStart).toEqual([
      'Morning: Stretch, running',
      { blockName: 'Morning', stopText: 'ends in 13 min,', needText: 'this needs 15 min' },
    ]);
    expect(day.now).toBe('Morning: Vitamins, running');
    expect(listRunStopNotes(day.state, Date.now())).toEqual([]);
    day.close();
  });

  it('starts "Stretch" of 10 minutes at 07:17 with the line about the buffer of 5 minutes', async () => {
    const tasks = [toTask('Shower', 1020), toTask('Stretch', 600)];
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

    expect(day.now).toBe('Morning: Stretch, running');
    expect(listRunStopNotes(day.state, Date.now())).toEqual([
      {
        blockName: 'Morning',
        stopText: 'ends in 13 min,',
        needText: 'with a buffer of 5 min, this needs 10 min',
      },
    ]);
    day.close();
  });

  it('interrupts the step at the end of the block, and keeps its 13 minutes', async () => {
    const tasks = [toTask('Shower', 1020), toTask('Stretch', 900)];
    const routine = toRoutine('Morning routine', tasks);
    const day = new CalendarDay({
      tasks,
      routines: [routine],
      blocks: [toTestBlock('Morning', { entries: toEntries([routine]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '07:30'])]),
    });
    await day.openAt('07:00');

    await day.playUntil('07:30');

    expect(day.now).toBe('nothing runs');
    expect(day.readStep('Stretch')).toMatchObject({ status: 'interrupted', elapsedSeconds: 780 });
    day.close();
  });

  it('ends "Morning" when you skip each step that is left', async () => {
    const tasks = [toTask('Shower', 1020), toTask('Stretch', 900), toTask('Vitamins', 900)];
    const routine = toRoutine('Morning routine', tasks);
    const day = new CalendarDay({
      tasks,
      routines: [routine],
      blocks: [toTestBlock('Morning', { entries: toEntries([routine]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '07:30'])]),
    });
    await day.openAt('07:00');
    await day.playUntil('07:18');

    await day.send({ type: 'stepSkipped' });
    const afterOneSkip = day.now;
    await day.send({ type: 'stepSkipped' });

    expect(afterOneSkip).toBe('Morning: Vitamins, running');
    expect(day.now).toBe('nothing runs');
    day.close();
  });

  it('removes the line when the event gets longer, and keeps the countdown', async () => {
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
    const before = listRunStopNotes(day.state, Date.now());

    await day.changeEvents([toTimedEvent('event', 'Morning', ['07:00', '07:50'])]);

    expect(before).toHaveLength(1);
    expect(listRunStopNotes(day.state, Date.now())).toEqual([]);
    expect(day.now).toBe('Morning: Stretch, running');
    expect((day.state.currentEndsAt - Date.now()) / 60_000).toBe(12);
    day.close();
  });

  it('starts "Grocery run" as the first step, and interrupts it after 20 minutes', async () => {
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

  it('keeps "Pack gym bag" going past the buffer, and starts "Vitamins" after it', async () => {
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
    expect(day.now).toBe('Morning: Vitamins, running');
    day.close();
  });

  it('starts "Load washer" of your own run before Morning, pauses it, and continues with 3 minutes when you resume', async () => {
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
    await day.playUntil('06:55');
    const beforeMorning = [day.now, ...listRunStopNotes(day.state, Date.now())];

    await day.playUntil('07:00');
    const atMorning = [day.now, ...day.waitingNames];
    await day.playUntil('07:31');
    const afterMorning = day.now;
    await day.send({ type: 'resumed' });

    expect(beforeMorning).toEqual([
      'Laundry: Load washer, running',
      { blockName: 'Morning', stopText: 'starts in 5 min,', needText: 'this needs 8 min' },
    ]);
    expect(atMorning).toEqual(['Morning: Shower, running', 'Laundry']);
    expect(afterMorning).toBe('Laundry: Load washer, paused');
    expect(day.now).toBe('Laundry: Load washer, running');
    expect((day.state.currentEndsAt - Date.now()) / 60_000).toBe(3);
    day.close();
  });
});
