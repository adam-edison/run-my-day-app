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

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the start of a block', () => {
  it('starts "Morning" when its event starts, without a press', async () => {
    const shower = toTask('Shower', 600);
    const routine = toRoutine('Morning routine', [shower]);
    const day = new CalendarDay({
      tasks: [shower],
      routines: [routine],
      blocks: [toTestBlock('Morning', { entries: toEntries([routine]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '08:00'])]),
    });
    await day.openAt('06:50');
    const before = day.now;

    await day.playUntil('07:00');

    expect(before).toBe('nothing runs');
    expect(day.now).toBe('Morning: Shower, running');
    day.close();
  });

  it('plays the routine and then the view, and ends at 07:18 when nothing is left', async () => {
    const shower = toTask('Shower', 600);
    const mirror = toTask('Wipe mirror', 480);
    const routine = toRoutine('Morning routine', [shower]);
    const tidy = toViewOf('Tidy', ['Wipe']);
    const day = new CalendarDay({
      tasks: [shower, mirror],
      routines: [routine],
      taskViews: [tidy],
      blocks: [toTestBlock('Morning', { entries: toEntries([routine, tidy]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '07:30'])]),
    });
    await day.openAt('07:00');
    const shown = [day.now];

    await day.playUntil('07:11');
    shown.push(day.now);
    await day.playUntil('07:18');
    shown.push(day.now);

    expect(shown).toEqual([
      'Morning: Shower, running',
      'Morning: Wipe mirror, running',
      'nothing runs',
    ]);
    expect(day.readTask('Wipe mirror')?.status).toBe('done');
    day.close();
  });

  it('says that "Morning" is overbooked by 15 minutes, and starts the first step', async () => {
    const tasks = [toTask('Shower', 900), toTask('Dress', 900), toTask('Eat', 900)];
    const routine = toRoutine('Morning routine', tasks);
    const day = new CalendarDay({
      tasks,
      routines: [routine],
      blocks: [toTestBlock('Morning', { entries: toEntries([routine]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '07:30'])]),
    });
    await day.openAt('07:00');

    expect(day.message).toEqual({ type: 'overbooked', name: 'Morning', overMinutes: 15 });
    expect(day.now).toBe('Morning: Shower, running');
    day.close();
  });

  it('says once that "Strech" matches no block, also after the app opens again', async () => {
    const day = new CalendarDay({
      blocks: [toTestBlock('Stretch')],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Strech', ['10:00', '11:00'])]),
    });
    await day.openAt('09:59');
    await day.playUntil('10:00');
    const atStart = day.message;
    await day.send({ type: 'messageClosed' });
    await day.change({});
    const afterClose = day.message;
    day.close();
    await day.openAt('10:20');

    expect(atStart).toEqual({ type: 'unmatched', title: 'Strech' });
    expect([afterClose, day.message]).toEqual([null, null]);
    expect(day.now).toBe('nothing runs');
    day.close();
  });

  it('runs nothing when the list of the block is empty', async () => {
    const day = new CalendarDay({
      blocks: [toTestBlock('Morning')],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '08:00'])]),
    });

    await day.openAt('07:00');

    expect([day.now, day.message]).toEqual(['nothing runs', null]);
    expect(day.starts).toEqual([]);
    day.close();
  });

  it('starts "Morning" again at 07:22 for a new task, and plays it', async () => {
    const shower = toTask('Wipe shower', 1080);
    const tidy = toViewOf('Tidy', ['Wipe']);
    const day = new CalendarDay({
      tasks: [shower],
      taskViews: [tidy],
      blocks: [toTestBlock('Morning', { entries: toEntries([tidy]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '07:30'])]),
    });
    await day.openAt('07:00');
    await day.playUntil('07:22');
    const inFreeTime = day.now;

    await day.change({ tasks: [...day.lists.tasks, toTask('Wipe mirror', 300)] });

    expect(inFreeTime).toBe('nothing runs');
    expect(day.now).toBe('Morning: Wipe mirror, running');
    expect(day.starts).toMatchObject([
      { blockName: 'Morning', isRestart: false },
      { blockName: 'Morning', isRestart: true },
    ]);
    day.close();
  });

  it('does not start again for "Vitamins", which you skipped in the routine', async () => {
    const vitamins = toTask('Vitamins', 300);
    const routine = toRoutine('Morning routine', [vitamins]);
    const day = new CalendarDay({
      tasks: [vitamins],
      routines: [routine],
      blocks: [toTestBlock('Morning', { entries: toEntries([routine]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '08:00'])]),
    });
    await day.openAt('07:15');

    await day.send({ type: 'stepSkipped' });
    await day.change({});
    await day.playUntil('07:40');

    expect(day.now).toBe('nothing runs');
    expect(day.readStep('Vitamins')?.status).toBe('ready');
    expect(day.starts.filter(start => 'blockId' in start)).toHaveLength(1);
    day.close();
  });

  it('plays a skipped task in a routine that you start yourself while the block is paused', async () => {
    const vitamins = toTask('Vitamins', 300);
    const shower = toTask('Shower', 600);
    const routine = toRoutine('Morning routine', [vitamins, shower]);
    const day = new CalendarDay({
      tasks: [vitamins, shower],
      routines: [routine],
      blocks: [toTestBlock('Morning', { entries: toEntries([routine]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '08:00'])]),
    });
    await day.openAt('07:00');
    await day.send({ type: 'stepSkipped' });

    await day.startRoutine(routine.id);

    expect(day.now).toBe('Morning routine: Vitamins, running');
    expect(day.waitingNames).toEqual(['Morning']);
    day.close();
  });

  it('plays "Wipe mirror", added during "Wipe plants", in the same run of the view', async () => {
    const plants = toTask('Wipe plants', 600);
    const tidy = toViewOf('Tidy', ['Wipe']);
    const day = new CalendarDay({
      tasks: [plants],
      taskViews: [tidy],
      blocks: [toTestBlock('Morning', { entries: toEntries([tidy]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '08:00'])]),
    });
    await day.openAt('07:00');
    await day.playUntil('07:05');

    await day.change({ tasks: [...day.lists.tasks, toTask('Wipe mirror', 300)] });
    const afterChange = [day.now, day.stepsAhead];
    await day.playUntil('07:11');

    expect(afterChange).toEqual(['Morning: Wipe plants, running', ['Wipe plants', 'Wipe mirror']]);
    expect(day.now).toBe('Morning: Wipe mirror, running');
    day.close();
  });

  it('keeps the list that the block had when it started', async () => {
    const shower = toTask('Shower', 600);
    const dress = toTask('Dress', 600);
    const routine = toRoutine('Morning routine', [shower]);
    const evening = toRoutine('Evening routine', [dress]);
    const morning = toTestBlock('Morning', { entries: toEntries([routine]) });
    const day = new CalendarDay({
      tasks: [shower, dress],
      routines: [routine, evening],
      blocks: [morning],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '08:00'])]),
    });
    await day.openAt('07:00');

    await day.change({
      blocks: [{ ...morning, name: 'Dawn', entries: toEntries([routine, evening]) }],
    });

    expect(day.now).toBe('Morning: Shower, running');
    expect(day.stepsAhead).toEqual(['Shower']);
    day.close();
  });
});
