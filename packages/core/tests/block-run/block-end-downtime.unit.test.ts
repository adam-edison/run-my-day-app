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

describe('a block whose first end passes while the app is closed', () => {
  it('plays "Laundry" for 15 minutes and not again when "Work" ended at 10:20 while the app was closed', async () => {
    const laundry = toStepTask('Laundry', [
      ['Load washer', 5],
      ['Wash', 45, 'background'],
      ['Fold', 30],
    ]);
    const vacuum = toTask('Vacuum', 3600);
    const routine = toRoutine('Housework', [laundry, vacuum]);
    const day = new CalendarDay({
      tasks: [laundry, vacuum],
      routines: [routine],
      blocks: [toTestBlock('Work', { entries: toEntries([routine]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Work', ['09:00', '10:20'])]),
    });
    await day.openAt('09:00');
    await day.playUntil('09:20');
    day.close();

    await day.openAt('10:30');
    await day.playUntil('11:30');

    expect(day.now).toBe('nothing runs');
    expect(day.readStep('Vacuum')).toMatchObject({ status: 'done' });
    expect(day.readTask('Laundry')?.steps).toMatchObject([
      { status: 'done' },
      { status: 'done' },
      { title: 'Fold', status: 'interrupted', elapsedSeconds: 900 },
    ]);
    day.close();
  });

  it('gives "Write" 15 of 90 minutes at 10:15 when "Work" got one hour longer while the app was closed', async () => {
    const write = toTask('Write', 5400);
    const routine = toRoutine('Writing', [write]);
    const day = new CalendarDay({
      tasks: [write],
      routines: [routine],
      blocks: [toTestBlock('Work', { entries: toEntries([routine]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Work', ['09:00', '10:00'])]),
    });
    await day.openAt('09:00');
    await day.playUntil('09:30');
    day.close();
    const calendarRead = toCalendarRead([toTimedEvent('event', 'Work', ['09:00', '11:00'])]);
    day.lists = { ...day.lists, calendarRead };

    await day.openAt('10:15');
    await day.playUntil('10:16');

    expect(day.now).toBe('Work: Write, running');
    expect((day.state.currentEndsAt - Date.now()) / 60_000).toBe(14);
    expect(day.state.blockEndsAt).toBe(Date.parse('2026-12-28T11:00:00.000Z'));
    expect(day.starts.filter(start => 'blockId' in start)).toHaveLength(1);
    day.close();
  });
});
