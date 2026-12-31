import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toTestBlock } from '../_fixtures/block/test-block';
import { CalendarDay, toCalendarRead, toEntries } from '../_fixtures/block-run/calendar-day';
import { toTimedEvent } from '../_fixtures/block-run/timed-events';
import { toRoutine, toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import { toStepTask } from '../_fixtures/routine-run/background-run';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('your own run with "Wash" in the background when "Work" starts at 10:00 while the app is closed', () => {
  it('pauses "Fold" at 10:00 with 10 of 30 minutes played when the run waited for "Wash"', async () => {
    const laundry = toStepTask('Laundry', [
      ['Load washer', 5],
      ['Wash', 45, 'background'],
      ['Fold', 30],
    ]);
    const write = toTask('Write', 1200);
    const [housework, writing] = [toRoutine('Housework', [laundry]), toRoutine('Writing', [write])];
    const day = new CalendarDay({
      tasks: [laundry, write],
      routines: [housework, writing],
      blocks: [toTestBlock('Work', { entries: toEntries([writing]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Work', ['10:00', '10:30'])]),
    });
    await day.openAt('09:00');
    await day.startRoutine(housework.id);
    await day.playUntil('09:30');
    const beforeClose = day.now;
    day.close();

    await day.openAt('10:15');
    const atOpening = [day.now, ...day.waitingNames];
    await day.playUntil('10:31');

    expect(beforeClose).toBe('Housework: nothing, waiting');
    expect(atOpening).toEqual(['Work: Write, running', 'Housework']);
    expect(day.now).toBe('Housework: Laundry, paused');
    expect(new Date(day.state.pausedAt ?? 0).toISOString()).toBe('2026-12-28T10:00:00.000Z');
    expect((day.state.currentEndsAt - (day.state.pausedAt ?? 0)) / 60_000).toBe(20);
    day.close();
  });

  it('keeps "Fold" paused since 10:00 when "Vacuum" ran at closing and "Work" is over', async () => {
    const laundry = toStepTask('Laundry', [
      ['Load washer', 5],
      ['Wash', 45, 'background'],
      ['Fold', 30],
    ]);
    const [vacuum, write] = [toTask('Vacuum', 1800), toTask('Write', 1200)];
    const [housework, writing] = [
      toRoutine('Housework', [laundry, vacuum]),
      toRoutine('Writing', [write]),
    ];
    const day = new CalendarDay({
      tasks: [laundry, vacuum, write],
      routines: [housework, writing],
      blocks: [toTestBlock('Work', { entries: toEntries([writing]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Work', ['10:00', '10:30'])]),
    });
    await day.openAt('09:00');
    await day.startRoutine(housework.id);
    await day.playUntil('09:20');
    day.close();

    await day.openAt('10:45');
    await day.playUntil('10:46');

    expect(day.now).toBe('Housework: Laundry, paused');
    expect(day.readStep('Vacuum')).toMatchObject({ status: 'done' });
    expect(new Date(day.state.pausedAt ?? 0).toISOString()).toBe('2026-12-28T10:00:00.000Z');
    expect((day.state.currentEndsAt - (day.state.pausedAt ?? 0)) / 60_000).toBe(20);
    day.close();
  });

  it('keeps "Fold" paused since 10:00 when only "Wash" went on after the run stopped', async () => {
    const laundry = toStepTask('Laundry', [
      ['Load washer', 5],
      ['Wash', 45, 'background'],
      ['Fold', 30],
    ]);
    const [vacuum, write] = [toTask('Vacuum', 1800), toTask('Write', 1200)];
    const [housework, writing] = [
      toRoutine('Housework', [laundry, vacuum]),
      toRoutine('Writing', [write]),
    ];
    const day = new CalendarDay({
      tasks: [laundry, vacuum, write],
      routines: [housework, writing],
      blocks: [toTestBlock('Work', { entries: toEntries([writing]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Work', ['10:00', '10:30'])]),
    });
    await day.openAt('09:00');
    await day.startRoutine(housework.id);
    await day.playUntil('09:10');
    await day.send({ type: 'stopConfirmed' });
    await day.playUntil('09:20');
    const beforeClose = day.now;
    day.close();

    await day.openAt('10:45');
    await day.playUntil('10:46');

    expect(beforeClose).toBe('nothing runs');
    expect(day.now).toBe('Housework: Laundry, paused');
    expect(new Date(day.state.pausedAt ?? 0).toISOString()).toBe('2026-12-28T10:00:00.000Z');
    expect((day.state.currentEndsAt - (day.state.pausedAt ?? 0)) / 60_000).toBe(20);
    day.close();
  });
});
