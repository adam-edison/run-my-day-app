import { describe, expect, it } from 'vitest';

import { toTestBlock } from '../_fixtures/block/test-block';
import { toSteppedTask } from '../_fixtures/block-run/block-play';
import { toEntries, toViewOf } from '../_fixtures/block-run/calendar-day';
import { timed } from '../_fixtures/day-timeline/utc-day';
import { readPlanDay, toDatedTask, toEveryWeekTask } from '../_fixtures/plan-view/plan-days';
import { toRoutine, toTask } from '../_fixtures/routine-editor/ready-routine-editor';

describe('the work planned in a block', () => {
  it('does not count a step in the background', () => {
    const laundry = toSteppedTask('Laundry', [300, 2400, 300]);
    const steps = laundry.steps.map((step, index) => ({ ...step, runsInBackground: index === 1 }));
    const view = toViewOf('Home', ['Laundry']);

    const rows = readPlanDay({
      now: '2026-03-02T06:00',
      events: [timed('Home', '2026-03-02T09:00', '2026-03-02T09:30')],
      blocks: [toTestBlock('Home', { entries: toEntries([view]) })],
      taskViews: [view],
      tasks: [{ ...laundry, steps }],
    });

    expect(rows).toEqual(['9:00 Home | 10 min of 30 min', '- Laundry, 10 min']);
  });

  it('plans 0 min when the buffer is as long as the event, and is over by all of the work', () => {
    const mop = toTask('Mop', 900);
    const cleaning = toRoutine('Cleaning', [mop]);

    const rows = readPlanDay({
      now: '2026-03-02T06:00',
      events: [timed('Home', '2026-03-02T09:00', '2026-03-02T09:30')],
      blocks: [toTestBlock('Home', { bufferMinutes: 30, entries: toEntries([cleaning]) })],
      routines: [cleaning],
      tasks: [mop],
    });

    expect(rows).toEqual(['9:00 Home | 0 min of 0 min | over by 15']);
  });

  it('repeats the list of a repeating block until its time is up, and is not over', () => {
    const rounds = {
      ...toDatedTask('Squats', 10, '2026-03-02'),
      repeat: toEveryWeekTask('Squats', 10, '2026-03-02').repeat,
      extraCompletions: true,
    };
    const training = toRoutine('Training', [rounds]);

    const rows = readPlanDay({
      now: '2026-03-02T06:00',
      events: [timed('Workout', '2026-03-02T09:00', '2026-03-02T09:25')],
      blocks: [toTestBlock('Workout', { isRepeating: true, entries: toEntries([training]) })],
      routines: [training],
      tasks: [rounds],
    });

    expect(rows).toEqual([
      '9:00 Workout | 25 min of 25 min',
      '- Training, 10 min',
      '- Training, 10 min',
      '- Training, 5 min of 10 min',
    ]);
  });

  it('stops repeating a list that has only steps in the background', () => {
    const dishes = {
      ...toDatedTask('Dishwasher', 60, '2026-03-02'),
      repeat: toEveryWeekTask('Dishwasher', 60, '2026-03-02').repeat,
      extraCompletions: true,
    };
    const task = {
      ...dishes,
      steps: dishes.steps.map(step => ({ ...step, runsInBackground: true })),
    };
    const kitchen = toRoutine('Kitchen', [task]);

    const rows = readPlanDay({
      now: '2026-03-02T06:00',
      events: [timed('Kitchen', '2026-03-02T09:00', '2026-03-02T09:30')],
      blocks: [toTestBlock('Kitchen', { isRepeating: true, entries: toEntries([kitchen]) })],
      routines: [kitchen],
      tasks: [task],
    });

    expect(rows).toEqual(['9:00 Kitchen | 0 min of 30 min', '- Kitchen, 0 min']);
  });

  it('leaves out an archived routine, a Done task, a Canceled task, an all-day event, and an event without a block', () => {
    const archived = { ...toRoutine('Old routine', [toTask('Shower', 600)]), isArchived: true };
    const everything = toViewOf('Everything', ['Paid', 'Dropped']);

    const rows = readPlanDay({
      now: '2026-03-02T06:00',
      events: [
        timed('Morning', '2026-03-02T07:00', '2026-03-02T08:00'),
        timed('Dentist', '2026-03-02T09:00', '2026-03-02T10:00'),
        {
          kind: 'allDay',
          googleEventId: 'holiday',
          title: 'Morning',
          startDate: '2026-03-02',
          endDate: '2026-03-03',
        },
      ],
      blocks: [toTestBlock('Morning', { entries: toEntries([archived, everything]) })],
      routines: [archived],
      taskViews: [everything],
      tasks: [
        { ...toTask('Paid', 600), status: 'done' },
        { ...toTask('Dropped', 600), status: 'canceled' },
      ],
    });

    expect(rows).toEqual(['7:00 Morning | 0 min of 1 h']);
  });

  it('shows a task without a due date in a routine only in the first block that has time to finish it', () => {
    const task = toTask('Fix the shelf', 600);
    const fixing = toRoutine('Fixing', [task]);
    const entries = toEntries([fixing]);

    const rows = readPlanDay({
      now: '2026-03-02T06:00',
      events: [
        timed('Morning', '2026-03-02T07:00', '2026-03-02T07:04'),
        timed('Noon', '2026-03-02T12:00', '2026-03-02T13:00'),
        timed('Evening', '2026-03-02T19:00', '2026-03-02T20:00'),
      ],
      blocks: ['Morning', 'Noon', 'Evening'].map(name => toTestBlock(name, { entries })),
      routines: [fixing],
      tasks: [task],
    });

    expect(rows).toEqual([
      '7:00 Morning | 4 min of 4 min | over by 6',
      '- Fixing, 4 min of 10 min',
      '12:00 Noon | 6 min of 1 h',
      '- Fixing, 6 min',
      '19:00 Evening | 0 min of 1 h',
    ]);
  });

  it('continues a task at its next step in the later block', () => {
    const report = toSteppedTask('Report', [600, 600, 600]);
    const view = toViewOf('Work', ['Report']);
    const entries = toEntries([view]);

    const rows = readPlanDay({
      now: '2026-03-02T06:00',
      events: [
        timed('Work', '2026-03-02T09:00', '2026-03-02T09:15'),
        timed('Late work', '2026-03-02T14:00', '2026-03-02T15:00'),
      ],
      blocks: [toTestBlock('Work', { entries }), toTestBlock('Late work', { entries })],
      taskViews: [view],
      tasks: [report],
    });

    expect(rows).toEqual([
      '9:00 Work | 15 min of 15 min',
      '- Report, 15 min of 30 min',
      '14:00 Late work | 15 min of 1 h',
      '- Report, 15 min',
    ]);
  });

  it('gives two blocks that overlap their whole length', () => {
    const work = toViewOf('Work', ['Write']);
    const sport = toViewOf('Sport', ['Run']);

    const rows = readPlanDay({
      now: '2026-03-02T06:00',
      events: [
        timed('Morning', '2026-03-02T07:00', '2026-03-02T08:00'),
        timed('Workout', '2026-03-02T07:30', '2026-03-02T08:30'),
      ],
      blocks: [
        toTestBlock('Morning', { entries: toEntries([work]) }),
        toTestBlock('Workout', { entries: toEntries([sport]) }),
      ],
      taskViews: [work, sport],
      tasks: [toTask('Write', 3600), toTask('Run', 3600)],
    });

    expect(rows).toEqual([
      '7:00 Morning | 1 h of 1 h',
      '- Write, 1 h',
      '7:30 Workout | 1 h of 1 h',
      '- Run, 1 h',
    ]);
  });
});
