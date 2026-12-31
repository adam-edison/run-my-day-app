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

describe('a block while the app is closed', () => {
  it('starts "Morning" at 07:20 with the whole 10 minutes of "Shower" and its end unchanged', async () => {
    const shower = toTask('Shower', 600);
    const routine = toRoutine('Morning routine', [shower]);
    const day = new CalendarDay({
      tasks: [shower],
      routines: [routine],
      blocks: [toTestBlock('Morning', { entries: toEntries([routine]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '08:00'])]),
    });

    await day.openAt('07:20');

    expect(day.now).toBe('Morning: Shower, running');
    expect((day.state.currentEndsAt - Date.now()) / 60_000).toBe(10);
    expect(day.state.blockEndsAt).toBe(Date.parse('2026-12-28T08:00:00.000Z'));
    day.close();
  });

  it('resumes "Stretch" at 07:40 with the 5 minutes that it had at 07:10', async () => {
    const stretch = toTask('Stretch', 900);
    const routine = toRoutine('Morning routine', [stretch]);
    const day = new CalendarDay({
      tasks: [stretch],
      routines: [routine],
      blocks: [toTestBlock('Morning', { entries: toEntries([routine]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:05', '08:00'])]),
    });
    await day.openAt('07:05');
    await day.playUntil('07:10');
    day.close();

    await day.openAt('07:40');

    expect(day.now).toBe('Morning: Stretch, running');
    expect((day.state.currentEndsAt - Date.now()) / 60_000).toBe(10);
    expect(day.starts.filter(start => 'blockId' in start)).toHaveLength(1);
    day.close();
  });

  it('ends "Morning" at 08:00 when the app opens at 08:15, with the time that "Shower" had', async () => {
    const shower = toTask('Shower', 1800);
    const routine = toRoutine('Morning routine', [shower]);
    const day = new CalendarDay({
      tasks: [shower],
      routines: [routine],
      blocks: [toTestBlock('Morning', { entries: toEntries([routine]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:30', '08:00'])]),
    });
    await day.openAt('07:30');
    await day.playUntil('07:40');
    day.close();

    await day.openAt('08:15');

    expect([day.now, day.message]).toEqual(['nothing runs', null]);
    expect(day.readStep('Shower')).toMatchObject({ status: 'interrupted', elapsedSeconds: 600 });
    expect(day.ends).toMatchObject([
      { routineName: 'Morning routine', endedAt: '2026-12-28T08:00:00.000Z' },
      { blockName: 'Morning', endedAt: '2026-12-28T08:00:00.000Z' },
    ]);
    day.close();
  });

  it('starts nothing for an event that started and ended while the app was closed', async () => {
    const stretch = toTask('Stretch', 600);
    const routine = toRoutine('Stretching', [stretch]);
    const day = new CalendarDay({
      tasks: [stretch],
      routines: [routine],
      blocks: [toTestBlock('Stretch', { entries: toEntries([routine]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Stretch', ['09:00', '09:30'])]),
    });

    await day.openAt('11:00');

    expect(day.now).toBe('nothing runs');
    expect(day.starts).toEqual([]);
    expect(day.readStep('Stretch')?.status).toBe('ready');
    day.close();
  });

  it('does not name "Strech", which started while the app was closed', async () => {
    const day = new CalendarDay({
      blocks: [toTestBlock('Stretch')],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Strech', ['10:00', '11:00'])]),
    });

    await day.openAt('10:20');
    await day.playUntil('10:40');

    expect([day.now, day.message]).toEqual(['nothing runs', null]);
    day.close();
  });

  it('starts again after a new start of the app when its event gets longer', async () => {
    const squats = toTask('Squats', 1800);
    const routine = toRoutine('Training', [squats]);
    const day = new CalendarDay({
      tasks: [squats],
      routines: [routine],
      blocks: [toTestBlock('Workout', { entries: toEntries([routine]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Workout', ['09:00', '09:20'])]),
    });
    await day.openAt('09:00');
    await day.playUntil('09:25');
    day.close();
    await day.openAt('09:30');

    await day.changeEvents([toTimedEvent('event', 'Workout', ['09:00', '10:00'])]);

    expect(day.now).toBe('Workout: Squats, running');
    expect((day.state.currentEndsAt - Date.now()) / 60_000).toBe(10);
    day.close();
  });

  it('gives "Stretch" the 9 minutes that it had left when the app closed', async () => {
    const tasks = [toTask('Shower', 300), toTask('Stretch', 600)];
    const routine = toRoutine('Morning routine', tasks);
    const day = new CalendarDay({
      tasks,
      routines: [routine],
      blocks: [toTestBlock('Morning', { entries: toEntries([routine]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '07:14'])]),
    });
    await day.openAt('07:00');
    await day.playUntil('07:06');
    const beforeClose = day.now;
    day.close();
    await day.openAt('07:12');

    await day.changeEvents([toTimedEvent('event', 'Morning', ['07:00', '08:00'])]);

    expect(beforeClose).toBe('Morning: Stretch, running');
    expect(day.now).toBe('Morning: Stretch, running');
    expect(day.state.currentEndsAt - Date.now()).toBe(540_000);
    day.close();
  });
});
