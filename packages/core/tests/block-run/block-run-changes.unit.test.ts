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

describe('a change of the items while a block runs', () => {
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

  it('keeps the filter that a view had when the block started', async () => {
    const plants = toTask('Water plants', 600);
    const invoice = toTask('Pay invoice', 600);
    const tidy = toViewOf('Tidy', ['Water']);
    const day = new CalendarDay({
      tasks: [plants, invoice],
      taskViews: [tidy],
      blocks: [toTestBlock('Morning', { entries: toEntries([tidy]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '08:00'])]),
    });
    await day.openAt('07:00');

    await day.change({ taskViews: [{ ...tidy, filter: toViewOf('Tidy', ['Pay']).filter }] });

    expect(day.now).toBe('Morning: Water plants, running');
    expect(day.stepsAhead).toEqual(['Water plants']);
    day.close();
  });

  it('passes over "Wipe mirror" when you finish it on another device', async () => {
    const [plants, mirror, table] = [
      toTask('Wipe plants', 600),
      toTask('Wipe mirror', 600),
      toTask('Wipe table', 600),
    ];
    const tidy = toViewOf('Tidy', ['Wipe']);
    const day = new CalendarDay({
      tasks: [plants, mirror, table],
      taskViews: [tidy],
      blocks: [toTestBlock('Morning', { entries: toEntries([tidy]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '08:00'])]),
    });
    await day.openAt('07:00');
    const steps = mirror.steps.map(step => ({ ...step, status: 'done' as const }));

    await day.change({ tasks: [plants, { ...mirror, status: 'done', steps }, table] });
    await day.playUntil('07:11');

    expect(day.now).toBe('Morning: Wipe table, running');
    day.close();
  });

  it('reads all tasks only once when you press Done on "Shower"', async () => {
    const tasks = [toTask('Shower', 600), toTask('Dress', 600)];
    const routine = toRoutine('Morning routine', tasks);
    const day = new CalendarDay({
      tasks,
      routines: [routine],
      blocks: [toTestBlock('Morning', { entries: toEntries([routine]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '08:00'])]),
    });
    await day.openAt('07:00');

    await day.send({ type: 'doneConfirmed' });

    expect(day.now).toBe('Morning: Dress, running');
    expect(day.readTask('Shower')?.status).toBe('done');
    expect(day.taskListReads).toBe(1);
    day.close();
  });

  it('plays the new title of a task that you changed before the block started', async () => {
    const shower = toTask('Shower', 600);
    const wash = toRoutine('Wash', [shower]);
    const day = new CalendarDay({
      tasks: [shower],
      routines: [wash],
      blocks: [toTestBlock('Morning', { entries: toEntries([wash]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '08:00'])]),
    });
    await day.openAt('06:50');

    await day.replaceTask({ ...shower, title: 'Take a bath' });
    await day.playUntil('07:01');

    expect(day.now).toBe('Morning: Take a bath, running');
    expect(day.taskListReads).toBe(1);
    day.close();
  });

  it('reads all tasks again when the changed task is gone', async () => {
    const [shower, dress] = [toTask('Shower', 600), toTask('Dress', 600)];
    const tidy = toViewOf('Tidy', ['Shower', 'Dress']);
    const day = new CalendarDay({
      tasks: [shower, dress],
      taskViews: [tidy],
      blocks: [toTestBlock('Morning', { entries: toEntries([tidy]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '08:00'])]),
    });
    await day.openAt('07:00');
    day.lists = { ...day.lists, tasks: [shower] };

    await day.send({ type: 'itemsChanged', changedTaskId: dress.id });

    expect(day.stepsAhead).toEqual(['Shower']);
    expect(day.taskListReads).toBe(2);
    day.close();
  });

  it('does not save a routine again when a task changes and the next block stays the same', async () => {
    const [shower, dress] = [toTask('Shower', 600), toTask('Dress', 600)];
    const routine = toRoutine('Morning routine', [shower, dress]);
    const day = new CalendarDay({
      tasks: [shower, dress],
      routines: [routine],
      blocks: [toTestBlock('Work', { entries: toEntries([routine]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Work', ['09:00', '10:00'])]),
    });
    await day.openAt('07:00');
    await day.startRoutine(routine.id);
    const savesBefore = day.runStore.saveRun.mock.calls.length;

    await day.replaceTask({ ...dress, title: 'Get dressed' });

    expect(day.now).toBe('Morning routine: Shower, running');
    expect(day.runStore.saveRun).toHaveBeenCalledTimes(savesBefore);
    day.close();
  });
});
