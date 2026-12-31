import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { listRunStopNotes, toRunOutline } from '../../src/routine-run/routine-run';
import { toTestBlock } from '../_fixtures/block/test-block';
import {
  CalendarDay,
  toCalendarRead,
  toEntries,
  toViewOf,
} from '../_fixtures/block-run/calendar-day';
import { toTimedEvent } from '../_fixtures/block-run/timed-events';
import { toRoutineWithViews } from '../_fixtures/routine/routine-views';
import { toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import { toRecordedName } from '../_fixtures/routine-run/logged-run';
import { toNewYorkContext } from '../_fixtures/task-view/view-tasks';

const limit = { unit: 'minutes' as const, count: 10 };

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('a view with a limit of 10 minutes in a block', () => {
  it('stops "Pack gym bag" in overtime at 09:10, and starts "Email"', async () => {
    const pack = toTask('Pack gym bag', 300);
    const gymBag = { ...pack, steps: pack.steps.map(step => ({ ...step, waitForDone: true })) };
    const errands = { ...toViewOf('Errands', ['Pack']), limit };
    const email = toViewOf('Mail', ['Email']);
    const day = new CalendarDay({
      tasks: [gymBag, toTask('Email', 600)],
      taskViews: [errands, email],
      blocks: [toTestBlock('Work', { entries: toEntries([errands, email]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Work', ['09:00', '10:00'])]),
    });
    await day.openAt('09:00');

    await day.playUntil('09:09');
    const before = day.now;
    await day.playUntil('09:10');

    expect(before).toBe('Work: Pack gym bag, running');
    expect(day.now).toBe('Work: Email, running');
    expect(day.readStep('Pack gym bag')).toMatchObject({
      status: 'interrupted',
      elapsedSeconds: 600,
    });
    day.close();
  });

  it('says that "Errands" ends in 3 min and that step C needs 5 min', async () => {
    const errands = { ...toViewOf('Errands', ['step']), limit };
    const tasks = [toTask('step A', 240), toTask('step B', 180), toTask('step C', 300)];
    const day = new CalendarDay({
      tasks,
      taskViews: [errands],
      blocks: [toTestBlock('Work', { entries: toEntries([errands]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Work', ['09:00', '10:00'])]),
    });
    await day.openAt('09:00');

    await day.playUntil('09:07');
    const notes = listRunStopNotes(day.state, Date.now());
    await day.playUntil('09:10');

    expect(notes).toEqual([
      { blockName: 'Errands', stopText: 'ends in 3 min,', needText: 'this needs 5 min' },
    ]);
    expect(day.now).toBe('nothing runs');
    expect(day.readStep('step C')).toMatchObject({ status: 'interrupted', elapsedSeconds: 180 });
    day.close();
  });

  it('names the block when the block ends before the view', async () => {
    const errands = { ...toViewOf('Errands', ['Clean']), limit };
    const day = new CalendarDay({
      tasks: [toTask('Clean car', 1800)],
      taskViews: [errands],
      blocks: [toTestBlock('Work', { entries: toEntries([errands]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Work', ['09:00', '09:08'])]),
    });
    await day.openAt('09:00');

    const notes = listRunStopNotes(day.state, Date.now());
    await day.playUntil('09:08');

    expect(notes).toMatchObject([{ blockName: 'Work', stopText: 'ends in 8 min,' }]);
    expect(day.readStep('Clean car')?.elapsedSeconds).toBe(480);
    day.close();
  });

  it('shows the stopped step as stopped in the list of steps', async () => {
    const errands = { ...toViewOf('Errands', ['Clean']), limit };
    const email = toViewOf('Mail', ['Email']);
    const day = new CalendarDay({
      tasks: [toTask('Clean car', 1800), toTask('Email', 600)],
      taskViews: [errands, email],
      blocks: [toTestBlock('Work', { entries: toEntries([errands, email]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Work', ['09:00', '10:00'])]),
    });
    await day.openAt('09:00');

    await day.playUntil('09:10');

    const lines = toRunOutline(day.state, new Set());
    expect(lines.map(({ name, phase, detail }) => [name, phase, detail])).toEqual([
      ['Clean car', 'stopped', 'stopped'],
      ['Email', 'left', '1 step'],
      ['Do it', 'current', ''],
    ]);
    day.close();
  });
});

describe('a routine with a view in a block', () => {
  it('records one run of the routine, and its view stops "Clean car" after 10 min', async () => {
    const bed = toTask('Make bed', 300);
    const car = toTask('Clean car', 1800);
    const shower = toTask('Shower', 300);
    const errands = { ...toViewOf('Errands', ['Clean']), limit };
    const context = toNewYorkContext('2026-12-28T09:00:00.000Z');
    const contents = { tasks: [bed, car, shower], context };
    const morning = toRoutineWithViews('Morning routine', [bed, errands, shower], contents);
    const day = new CalendarDay({
      tasks: [bed, car, shower],
      routines: [morning],
      taskViews: [errands],
      blocks: [toTestBlock('Work', { entries: toEntries([morning]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Work', ['09:00', '10:00'])]),
    });
    await day.openAt('09:00');
    const ahead = day.stepsAhead;

    await day.playUntil('09:15');
    const afterView = day.now;
    await day.playUntil('09:21');

    expect(ahead).toEqual(['Make bed', 'Clean car', 'Shower']);
    expect(afterView).toBe('Work: Shower, running');
    expect(day.starts.map(toRecordedName)).toEqual(['', 'Morning routine']);
    expect(day.ends.map(end => [toRecordedName(end), end.endedAt.slice(11, 16)])).toEqual([
      ['Morning routine', '09:20'],
      ['', '09:20'],
    ]);
    expect(day.ends[0]?.stepRuns.map(({ outcome }) => outcome)).toEqual([
      'done',
      'interrupted',
      'done',
    ]);
    day.close();
  });

  it('records a run of the routine for each pass of a block that repeats its list', async () => {
    const plants = {
      ...toTask('Water plants', 1200),
      due: { date: '2026-12-28', time: null, isOptional: false },
      repeat: {
        type: 'completionDate' as const,
        interval: 1,
        unit: 'days' as const,
        ends: { type: 'never' as const },
      },
    };
    const mail = toTask('Email', 1800);
    const errands = { ...toViewOf('Errands', ['Email']), limit };
    const context = toNewYorkContext('2026-12-28T09:00:00.000Z');
    const contents = { tasks: [plants, mail], context };
    const work = toRoutineWithViews('Work routine', [errands, plants], contents);
    const day = new CalendarDay({
      tasks: [plants, mail],
      routines: [work],
      taskViews: [errands],
      blocks: [toTestBlock('Work', { isRepeating: true, entries: toEntries([work]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Work', ['09:00', '10:00'])]),
    });
    await day.openAt('09:00');

    await day.playUntil('09:55');

    expect(day.starts.map(toRecordedName)).toEqual([
      '',
      'Work routine',
      'Work routine',
      'Work routine',
    ]);
    expect(day.readTask('Email')?.status).toBe('done');
    expect(day.now).toBe('nothing runs');
    day.close();
  });
});
