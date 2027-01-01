import { describe, expect, it } from 'vitest';

import { toBlockOutlook } from '../../src/block-screen/block-screen';
import { toTestBlock } from '../_fixtures/block/test-block';
import { toWeeklyTask } from '../_fixtures/block-run/block-play';
import { toTimedEvent } from '../_fixtures/block-run/timed-events';
import { toRoutine, toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import { toTestView } from '../_fixtures/task-view/test-view';

const emptyLists = {
  routines: [],
  tasks: [],
  taskViews: [],
  labels: [],
  skippedTasks: [],
  dayAndTimeHistory: [],
  blocksOnNow: [],
};

describe('the next event of a block', () => {
  it('says the time today, the day this week, the date later, and the end while it is on', () => {
    const morning = toTestBlock('Morning');
    const events = [toTimedEvent('event', ' morning ', ['14:00', '15:00'])];
    const calendarRead = { events, lastReadAt: null, blocksCalendarReads: [], daysAhead: 2 };
    const moments = [
      '2026-12-28T09:00:00.000Z',
      '2026-12-22T09:00:00.000Z',
      '2026-12-18T09:00:00.000Z',
      '2026-12-28T14:20:00.000Z',
      '2026-12-28T15:00:00.000Z',
    ];

    const texts = moments.map(now => {
      const input = { ...emptyLists, blocks: [morning], calendarRead, deviceTimeZone: 'UTC', now };
      return toBlockOutlook(morning, input).nextText;
    });

    expect(texts).toEqual(['today 14:00', 'Mon 14:00', 'Dec 28 14:00', 'until 15:00', null]);
  });
});

describe('the planned time of a block', () => {
  it('is over by 15 min with 45 minutes of work in a block of 30 minutes', () => {
    const tasks = [toTask('Shower', 900), toTask('Dress', 900), toTask('Eat', 900)];
    const routine = toRoutine('Morning routine', tasks);
    const entries = [{ id: crypto.randomUUID(), routineId: routine.id }];
    const morning = toTestBlock('Morning', { entries });
    const events = [toTimedEvent('event', 'Morning', ['07:00', '07:30'])];

    const outlook = toBlockOutlook(morning, {
      ...emptyLists,
      tasks,
      routines: [routine],
      blocks: [morning],
      calendarRead: { events, lastReadAt: null, blocksCalendarReads: [], daysAhead: 2 },
      deviceTimeZone: 'UTC',
      now: '2026-12-28T06:00:00.000Z',
    });

    expect(outlook).toEqual({
      nextText: 'today 7:00',
      daysRead: null,
      workText: '45 min',
      lengthText: '30 min',
      overMinutes: 15,
    });
  });

  it('counts the buffer, so 45 minutes of work are over by 5 min in 50 minutes with a buffer of 10', () => {
    const task = toTask('Write', 2700);
    const everything = toTestView('Everything');
    const entries = [{ id: crypto.randomUUID(), taskViewId: everything.id }];
    const focus = toTestBlock('Focus', { entries, bufferMinutes: 10 });
    const events = [toTimedEvent('event', 'Focus', ['07:00', '07:50'])];

    const outlook = toBlockOutlook(focus, {
      ...emptyLists,
      tasks: [task],
      taskViews: [everything],
      blocks: [focus],
      calendarRead: { events, lastReadAt: null, blocksCalendarReads: [], daysAhead: 2 },
      deviceTimeZone: 'UTC',
      now: '2026-12-28T06:00:00.000Z',
    });

    expect(outlook.overMinutes).toBe(5);
  });

  it('counts a weekly task that is due on the day of the event, and not one that is due later', () => {
    const tasks = [toWeeklyTask('Stretch', '2026-12-28'), toWeeklyTask('Read', '2026-12-29')];
    const routine = toRoutine('Morning routine', tasks);
    const entries = [{ id: crypto.randomUUID(), routineId: routine.id }];
    const morning = toTestBlock('Morning', { entries });
    const events = [toTimedEvent('event', 'Morning', ['07:00', '08:00'])];

    const outlook = toBlockOutlook(morning, {
      ...emptyLists,
      tasks,
      routines: [routine],
      blocks: [morning],
      calendarRead: { events, lastReadAt: null, blocksCalendarReads: [], daysAhead: 2 },
      deviceTimeZone: 'UTC',
      now: '2026-12-27T20:00:00.000Z',
    });

    expect(outlook.workText).toBe('10 min');
  });

  it('counts nothing for an archived routine', () => {
    const task = toTask('Shower', 900);
    const routine = { ...toRoutine('Morning routine', [task]), isArchived: true };
    const entries = [{ id: crypto.randomUUID(), routineId: routine.id }];
    const morning = toTestBlock('Morning', { entries });

    const outlook = toBlockOutlook(morning, {
      ...emptyLists,
      tasks: [task],
      routines: [routine],
      blocks: [morning],
      calendarRead: { events: [], lastReadAt: null, blocksCalendarReads: [], daysAhead: 2 },
      deviceTimeZone: 'UTC',
      now: '2026-12-28T06:00:00.000Z',
    });

    expect(outlook).toEqual({
      nextText: null,
      daysRead: null,
      workText: '0 min',
      lengthText: null,
      overMinutes: 0,
    });
  });
});
