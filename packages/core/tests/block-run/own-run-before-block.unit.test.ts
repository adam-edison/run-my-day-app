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

  it('does not count the time that the app was closed as time of "Fold"', async () => {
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

    expect(day.now).toBe('Morning: Shower, running');
    expect(day.waitingNames).toEqual(['Laundry']);
    expect(day.readStep('Fold')).toMatchObject({ status: 'ready' });
    day.close();
  });
});
