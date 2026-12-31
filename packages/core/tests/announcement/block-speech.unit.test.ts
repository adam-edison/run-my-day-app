import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toSpeechTexts } from '../../src/announcement/announcement';
import { toTaskWithSteps } from '../_fixtures/announcement/announced-run';
import { toMorningDay } from '../_fixtures/announcement/morning-day';
import { readSpeechTexts } from '../_fixtures/announcement/speech-texts';
import { toTestBlock } from '../_fixtures/block/test-block';
import {
  CalendarDay,
  toCalendarRead,
  toEntries,
  toViewOf,
} from '../_fixtures/block-run/calendar-day';
import { toTimedEvent } from '../_fixtures/block-run/timed-events';
import { toRoutine } from '../_fixtures/routine-editor/ready-routine-editor';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the speech of a block', () => {
  it('stays prepared at 07:00 while the app waits for the server before it starts the block', async () => {
    const shower = toTaskWithSteps('Shower', [{ title: 'Shower', estimateSeconds: 2700 }]);
    const home = toViewOf('Home', ['Shower']);
    const day = new CalendarDay({
      tasks: [shower],
      taskViews: [home],
      blocks: [toTestBlock('Morning', { entries: toEntries([home]) })],
      calendarRead: toCalendarRead([toTimedEvent('morning', 'Morning', ['07:00', '07:30'])]),
    });
    await day.openAt('06:59');
    day.runStore.readNewestRuns.mockReturnValue(new Promise(() => undefined));

    await day.playUntil('07:00:01');

    expect(day.now).toBe('nothing runs');
    expect(day.readDayTexts({ announcesFreeTime: false })).toEqual([
      'Morning',
      'Morning is overbooked by 15 minutes',
      'Shower',
      'Morning ends in 5 minutes',
      'Morning ended',
    ]);
    day.close();
  });

  it('is prepared for each number of minutes that a changed event can leave', async () => {
    const day = toMorningDay(['07:00', '07:30'], 180);
    await day.openAt('06:59');
    await day.playUntil('07:20');

    const texts = toSpeechTexts(day.state, { otherRuns: [], dayTexts: [], runnableTexts: [] });

    expect(texts).toEqual([
      'Morning',
      'Morning routine',
      'Stretch',
      'Pack',
      'Morning routine complete',
      'Morning ends in 3 minutes',
      'Morning ended',
      'Morning ends in 2 minutes',
      'Morning ends in 1 minute',
      'Morning ends in less than 1 minute',
    ]);
    day.close();
  });

  it('stays prepared while your own routine holds the block', async () => {
    const laundry = toTaskWithSteps('Laundry', [{ title: 'Fold', estimateSeconds: 600 }]);
    const day = toMorningDay(['07:00', '07:30'], 60);
    const chores = { ...toRoutine('Chores', [laundry]), id: 'chores' };
    const { tasks, routines } = day.lists;
    day.lists = { ...day.lists, tasks: [...tasks, laundry], routines: [...routines, chores] };
    await day.openAt('06:59');
    await day.playUntil('07:10');

    await day.startRoutine('chores');
    const texts = readSpeechTexts(day);

    expect(day.waitingNames).toEqual(['Morning']);
    expect(texts).toContain('Chores');
    expect(texts).toContain('Morning ended');
    day.close();
  });
});
