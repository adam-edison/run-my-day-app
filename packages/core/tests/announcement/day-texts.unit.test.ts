import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toSpeechTexts } from '../../src/announcement/announcement';
import { toTaskWithSteps } from '../_fixtures/announcement/announced-run';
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

describe('the announcements of the day that are prepared ahead', () => {
  it('lists the next block first, with its steps, then the later blocks and the titles of the events', async () => {
    const shower = toTaskWithSteps('Shower', [{ title: 'Shower', estimateSeconds: 2700 }]);
    const report = toTaskWithSteps('Report', [{ title: 'Report', estimateSeconds: 600 }]);
    const routine = toRoutine('Morning routine', [shower]);
    const work = toViewOf('Work view', ['Report']);
    const day = new CalendarDay(
      {
        tasks: [report, shower],
        routines: [routine],
        taskViews: [work],
        blocks: [
          toTestBlock('Work', { entries: toEntries([work]), warningSeconds: 90 }),
          toTestBlock('Morning', { entries: toEntries([routine]) }),
        ],
        calendarRead: toCalendarRead([
          toTimedEvent('work', 'Work', ['08:00', '09:00']),
          toTimedEvent('morning', 'Morning', ['07:00', '07:30']),
          toTimedEvent('dentist', 'Dentist', ['10:00', '10:30']),
        ]),
      },
      'UTC'
    );
    await day.openAt('06:00');

    const texts = day.readDayTexts({ announcesFreeTime: true });

    expect(texts).toEqual([
      'Free time until 07:00, then Morning',
      'Morning',
      'Morning is overbooked by 15 minutes',
      'Morning routine',
      'Shower',
      'Morning routine complete',
      'Morning ends in 5 minutes',
      'Morning ended',
      'Free time until 08:00, then Work',
      'Work',
      'Work ends in 1 minute 30 seconds',
      'Work ended',
      'Free time until 10:00, then Dentist',
      'Free time for the rest of the day',
    ]);
    day.close();
  });

  it('lists no text about free time while its switch is off, and only the name of an empty block', async () => {
    const day = new CalendarDay(
      {
        blocks: [toTestBlock('Morning')],
        calendarRead: toCalendarRead([
          toTimedEvent('morning', 'Morning', ['07:00', '07:30']),
          toTimedEvent('dentist', 'Dentist', ['10:00', '10:30']),
        ]),
      },
      'UTC'
    );
    await day.openAt('06:00');

    const texts = day.readDayTexts({ announcesFreeTime: false });

    expect(texts).toEqual(['Morning']);
    day.close();
  });

  it('leaves out the announcements that are off', async () => {
    const shower = toTaskWithSteps('Shower', [{ title: 'Shower', estimateSeconds: 2700 }]);
    const home = toViewOf('Home', ['Shower']);
    const silent = {
      announcesStart: false,
      announcesOverbooked: false,
      announcesWarning: false,
      announcesEnd: false,
    };
    const day = new CalendarDay(
      {
        tasks: [shower],
        taskViews: [home],
        blocks: [toTestBlock('Morning', { entries: toEntries([home]), ...silent })],
        calendarRead: toCalendarRead([toTimedEvent('morning', 'Morning', ['07:00', '07:30'])]),
      },
      'UTC'
    );
    await day.openAt('06:00');

    const texts = day.readDayTexts({ announcesFreeTime: false });

    expect(texts).toEqual(['Shower']);
    day.close();
  });

  it('lists each time that can be left when you resume, as long as the warning is held back', async () => {
    const shower = toTaskWithSteps('Shower', [{ title: 'Shower', estimateSeconds: 1200 }]);
    const home = toViewOf('Home', ['Shower']);
    const day = new CalendarDay({
      tasks: [shower],
      taskViews: [home],
      blocks: [toTestBlock('Morning', { entries: toEntries([home]), warningSeconds: 180 })],
      calendarRead: toCalendarRead([toTimedEvent('morning', 'Morning', ['07:00', '07:30'])]),
    });
    await day.openAt('07:00');
    const running = toSpeechTexts(day.state, { dayTexts: [], runnableTexts: [] });
    await day.playUntil('07:10');
    await day.send({ type: 'paused' });

    const paused = toSpeechTexts(day.state, { dayTexts: [], runnableTexts: [] });

    expect(running).toEqual(['Morning', 'Shower', 'Morning ends in 3 minutes', 'Morning ended']);
    expect(paused).toEqual([
      'Morning',
      'Shower',
      'Morning ended',
      'Morning ends in 2 minutes',
      'Morning ends in 1 minute',
      'Morning ends in less than 1 minute',
    ]);
    day.close();
  });
});
