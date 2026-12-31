import { describe, expect, it } from 'vitest';

import { toRunPlan } from '../../src/routine-run/run-plan.helpers';
import { toRoutine, toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import { completeAt, newYorkHistory, toPlayingTitles } from '../_fixtures/routine-run/routine-run';

const daily = {
  type: 'dueDates' as const,
  ifMissed: 'oweAll' as const,
  rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
  ends: { type: 'never' as const },
};

describe('which tasks play with extra completions', () => {
  it('plays "Meditate" again in the evening though it is due tomorrow, and passes over "Stretch"', () => {
    const morning = '2026-12-18T12:00:00.000Z';
    const evening = '2026-12-19T00:00:00.000Z';
    const meditate = {
      ...toTask('Meditate', 600),
      due: { date: '2026-12-18', time: null, isOptional: false },
      repeat: daily,
      extraCompletions: true,
    };
    const stretch = {
      ...toTask('Stretch', 300),
      due: { date: '2026-12-19', time: null, isOptional: false },
      repeat: daily,
      extraCompletions: false,
    };

    const morningRun = toPlayingTitles([meditate], morning);
    const afterMorning = completeAt(meditate, morning);
    const eveningRun = toPlayingTitles([afterMorning, stretch], evening);
    const afterEvening = completeAt(afterMorning, evening);

    expect(morningRun).toEqual(['Meditate']);
    expect(afterMorning.due?.date).toBe('2026-12-19');
    expect(eveningRun).toEqual(['Meditate']);
    expect(afterEvening).toMatchObject({ status: 'ready', due: { date: '2026-12-19' } });
  });

  it('plays "Meditate" on Tuesday evening though it is due Wednesday, and keeps it due Wednesday', () => {
    const meditate = {
      ...toTask('Meditate', 600),
      due: { date: '2026-12-15', time: null, isOptional: false },
      repeat: daily,
      extraCompletions: true,
    };

    const afterMorning = completeAt(meditate, '2026-12-15T12:00:00.000Z');
    const eveningRun = toPlayingTitles([afterMorning], '2026-12-16T00:00:00.000Z');
    const afterEvening = completeAt(afterMorning, '2026-12-16T00:20:00.000Z');

    expect(afterMorning).toMatchObject({ status: 'ready', due: { date: '2026-12-16' } });
    expect(eveningRun).toEqual(['Meditate']);
    expect(afterEvening).toMatchObject({ status: 'ready', due: { date: '2026-12-16' } });
  });

  it('plays a task both times that a routine has it, though its first play moves the due date', () => {
    const meditate = {
      ...toTask('Meditate', 600),
      due: { date: '2026-12-18', time: null, isOptional: false },
      repeat: daily,
      extraCompletions: true,
    };
    const routine = toRoutine('Evening routine', [meditate, toTask('Read', 60), meditate]);

    const { steps } = toRunPlan(
      { type: 'routine', routine },
      newYorkHistory,
      '2026-12-18T12:00:00.000Z'
    );

    expect(steps.map(step => [step.taskTitle, step.completionCount])).toEqual([
      ['Meditate', 0],
      ['Read', 0],
      ['Meditate', 1],
    ]);
  });

  it('plays a one-time task that is due next month, and passes over a Done, a Canceled, and an Archived task', () => {
    const extra = {
      due: { date: '2027-01-18', time: null, isOptional: false },
      extraCompletions: true,
    };
    const tasks = [
      { ...toTask('Practice scales', 60), ...extra },
      { ...toTask('Old song', 60), ...extra, status: 'done' as const },
      { ...toTask('Hard song', 60), ...extra, status: 'canceled' as const },
      { ...toTask('Lost song', 60), ...extra, status: 'archived' as const },
    ];

    const titles = toPlayingTitles(tasks, '2026-12-18T12:00:00.000Z');

    expect(titles).toEqual(['Practice scales']);
  });
});
