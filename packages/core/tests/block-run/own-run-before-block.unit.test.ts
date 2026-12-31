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

describe('your own run whose step needs more time than is left before "Morning" at 07:00', () => {
  it('continues when the app opens again at 06:58, and pauses for "Morning"', async () => {
    const [sort, fold, shower] = [toTask('Sort', 600), toTask('Fold', 900), toTask('Shower', 600)];
    const laundry = toRoutine('Laundry', [sort, fold]);
    const routine = toRoutine('Morning routine', [shower]);
    const day = new CalendarDay({
      tasks: [sort, fold, shower],
      routines: [laundry, routine],
      blocks: [toTestBlock('Morning', { entries: toEntries([routine]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '08:00'])]),
    });
    await day.openAt('06:45');
    await day.startRoutine(laundry.id);
    await day.playUntil('06:56');
    const beforeClose = day.now;
    day.close();

    await day.openAt('06:58');
    const afterOpening = day.now;
    await day.playUntil('07:01');

    expect([beforeClose, afterOpening]).toEqual([
      'Laundry: Fold, running',
      'Laundry: Fold, running',
    ]);
    expect(day.now).toBe('Morning: Shower, running');
    expect(day.waitingNames).toEqual(['Laundry']);
    expect(day.readStep('Fold')).toMatchObject({ status: 'ready' });
    day.close();
  });

  it('pauses "Laundry" at 07:00 with 10 of 15 minutes left for "Fold" when the app opens at 07:45', async () => {
    const [sort, fold, shower] = [toTask('Sort', 600), toTask('Fold', 900), toTask('Shower', 600)];
    const laundry = toRoutine('Laundry', [sort, fold]);
    const routine = toRoutine('Morning routine', [shower]);
    const day = new CalendarDay({
      tasks: [sort, fold, shower],
      routines: [laundry, routine],
      blocks: [toTestBlock('Morning', { entries: toEntries([routine]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '08:00'])]),
    });
    await day.openAt('06:45');
    await day.startRoutine(laundry.id);
    await day.playUntil('06:56');
    day.close();

    await day.openAt('07:45');
    const atOpening = [day.now, ...day.waitingNames];
    await day.playUntil('08:01');
    const afterMorning = day.now;
    await day.send({ type: 'resumed' });

    expect(atOpening).toEqual(['Morning: Shower, running', 'Laundry']);
    expect(afterMorning).toBe('Laundry: Fold, paused');
    expect(day.now).toBe('Laundry: Fold, running');
    expect((day.state.currentEndsAt - Date.now()) / 60_000).toBe(10);
    day.close();
  });

  it('keeps "Laundry" paused since 07:00 when "Morning" started and ended while the app was closed', async () => {
    const [sort, fold, shower] = [toTask('Sort', 900), toTask('Fold', 900), toTask('Shower', 600)];
    const laundry = toRoutine('Laundry', [sort, fold]);
    const routine = toRoutine('Morning routine', [shower]);
    const day = new CalendarDay({
      tasks: [sort, fold, shower],
      routines: [laundry, routine],
      blocks: [toTestBlock('Morning', { entries: toEntries([routine]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '08:00'])]),
    });
    await day.openAt('06:40');
    await day.startRoutine(laundry.id);
    await day.playUntil('06:45');
    day.close();

    await day.openAt('08:30');

    expect(day.now).toBe('Laundry: Fold, paused');
    expect(day.readStep('Sort')).toMatchObject({ status: 'done' });
    expect((day.state.currentEndsAt - (day.state.pausedAt ?? 0)) / 60_000).toBe(10);
    day.close();
  });
});

describe('your own run while the app is closed from 09:30 to 10:30, with "Work" in the calendar at 10:00', () => {
  it('goes on when "Work" has nothing to play', async () => {
    const laundry = toTask('Laundry', 7200);
    const housework = toRoutine('Housework', [laundry]);
    const day = new CalendarDay({
      tasks: [laundry],
      routines: [housework],
      blocks: [toTestBlock('Work')],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Work', ['10:00', '11:00'])]),
    });
    await day.openAt('09:00');
    await day.startRoutine(housework.id);
    await day.playUntil('09:30');
    day.close();

    await day.openAt('10:30');

    expect(day.now).toBe('Housework: Laundry, running');
    expect((day.state.currentEndsAt - Date.now()) / 60_000).toBe(30);
    day.close();
  });

  it('goes on when the event of "Work" was deleted while the app was closed', async () => {
    const [laundry, write] = [toTask('Laundry', 7200), toTask('Write', 1200)];
    const [housework, writing] = [toRoutine('Housework', [laundry]), toRoutine('Writing', [write])];
    const day = new CalendarDay({
      tasks: [laundry, write],
      routines: [housework, writing],
      blocks: [toTestBlock('Work', { entries: toEntries([writing]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Work', ['10:00', '11:00'])]),
    });
    await day.openAt('09:00');
    await day.startRoutine(housework.id);
    await day.playUntil('09:30');
    day.close();
    day.lists = { ...day.lists, calendarRead: toCalendarRead([]) };

    await day.openAt('10:30');

    expect(day.now).toBe('Housework: Laundry, running');
    expect((day.state.currentEndsAt - Date.now()) / 60_000).toBe(30);
    day.close();
  });
});
