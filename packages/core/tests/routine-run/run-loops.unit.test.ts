import { toRows, toTabata, toTexts } from '../_fixtures/routine-run/tabata';
import { describe, expect, it } from 'vitest';

import { toRunOutline, toRunPlace } from '../../src/routine-run/routine-run';
import { toLooplessStepSaves, toRunSteps } from '../../src/routine-run/run-plan.helpers';
import { toRoutine, toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import { newYorkHistory } from '../_fixtures/routine-run/routine-run';

const now = '2026-12-16T12:00:00.000Z';

describe('a run that plays loops', () => {
  it('plays every item of the group in order in each round, then the next step', () => {
    const routine = toRoutine('Morning routine', [toTabata(2, { work: 0, rest: 0 })]);

    const steps = toRunSteps(routine, newYorkHistory, now);

    expect(toTexts(steps)).toEqual(['Work 1/2', 'Rest 1/2', 'Work 2/2', 'Rest 2/2', 'Set break']);
  });

  it("plays each of a step's own loops inside every round", () => {
    const tabata = toTabata(2, { work: 0, rest: 0 });
    const [work] = tabata.steps;
    const steps = work === undefined ? [] : [{ ...work, loopCount: 3 }];
    const routine = toRoutine('Morning routine', [{ ...tabata, steps }]);

    const runSteps = toRunSteps(routine, newYorkHistory, now);

    expect(runSteps.map(step => [step.group?.roundNumber, step.loopNumber])).toEqual([
      [1, 1],
      [1, 2],
      [1, 3],
      [2, 1],
      [2, 2],
      [2, 3],
    ]);
  });

  it('continues at "Rest" of round 3 after a stop there, then "Work" of round 4', () => {
    const routine = toRoutine('Morning routine', [toTabata(8, { work: 3, rest: 2 })]);

    const steps = toRunSteps(routine, newYorkHistory, now);

    expect(toTexts(steps).slice(0, 3)).toEqual(['Rest 3/8', 'Work 4/8', 'Rest 4/8']);
    expect(steps[0]?.estimateSeconds).toBe(10);
  });

  it('ends after round 5, after round 3, and before the group when "Round" changes to 5, 3, and 2', () => {
    const plays = [5, 3, 2].map(loopCount => {
      const routine = toRoutine('Morning routine', [toTabata(loopCount, { work: 3, rest: 2 })]);
      return toTexts(toRunSteps(routine, newYorkHistory, now));
    });

    expect(plays).toEqual([
      ['Rest 3/5', 'Work 4/5', 'Rest 4/5', 'Work 5/5', 'Rest 5/5', 'Set break'],
      ['Rest 3/3', 'Set break'],
      ['Set break'],
    ]);
  });

  it('completes the steps with no loops left when the run starts', () => {
    const routine = toRoutine('Morning routine', [toTabata(2, { work: 3, rest: 2 })]);

    const saves = toLooplessStepSaves(routine, newYorkHistory, now);

    expect(saves.map(save => [save.stepTitle, save.request.timeSpentSeconds])).toEqual([
      ['Work', null],
      ['Rest', null],
    ]);
  });

  it('skips an empty group', () => {
    const tabata = toTabata(8, { work: 0, rest: 0 });
    const steps = tabata.steps.filter(step => step.groupId === null);
    const routine = toRoutine('Morning routine', [{ ...tabata, steps }]);

    expect(toTexts(toRunSteps(routine, newYorkHistory, now))).toEqual(['Set break']);
  });
});

describe('the outline of a run', () => {
  it('opens only the routine, the task, and the group around "Rest" of round 3, and counts the steps of the others', () => {
    const circuit = toRoutine('Circuit', [toTabata(8, { work: 3, rest: 2 })]);
    const breakfast = toTask('Breakfast', 600);
    const entries = [
      { id: 'circuit', routine: circuit },
      { id: 'breakfast', task: breakfast },
    ];
    const routine = { ...toRoutine('Morning routine', []), entries };
    const steps = toRunSteps(routine, newYorkHistory, now);

    const lines = toRunOutline({ steps, currentIndex: 0 }, new Set());

    expect(lines.map(line => [line.depth, line.name, line.detail, line.phase, line.fold])).toEqual([
      [0, 'Circuit', '3 steps', 'left', 'keptOpen'],
      [1, 'Tabata', '3 steps', 'left', 'keptOpen'],
      [2, 'Round', '3 of 8', 'left', 'keptOpen'],
      [3, 'Work', '', 'done', 'none'],
      [3, 'Rest', '', 'current', 'none'],
      [2, 'Set break', '', 'left', 'none'],
      [0, 'Breakfast', '1 step', 'left', 'closed'],
    ]);
    expect(lines.find(line => line.name === 'Round')?.estimateSeconds).toBe(240);
  });

  it('opens a task and its group that you press, and keeps the rest closed', () => {
    const tabata = toTabata(8, { work: 0, rest: 0 });
    const routine = toRoutine('Morning routine', [toTask('Shower', 60), tabata]);
    const steps = toRunSteps(routine, newYorkHistory, now);
    const closed = toRunOutline({ steps, currentIndex: 0 }, new Set());
    const taskKey = closed.find(line => line.name === 'Tabata')?.key ?? '';

    const withTask = toRunOutline({ steps, currentIndex: 0 }, new Set([taskKey]));
    const groupKey = withTask.find(line => line.name === 'Round')?.key ?? '';
    const withGroup = toRunOutline({ steps, currentIndex: 0 }, new Set([taskKey, groupKey]));

    expect(toRows(closed).slice(2)).toEqual([['Tabata', '3 steps', 'closed']]);
    expect(toRows(withTask).slice(2)).toEqual([
      ['Tabata', '3 steps', 'open'],
      ['Round', '8 loops', 'closed'],
      ['Set break', '', 'none'],
    ]);
    expect(toRows(withGroup).slice(3)).toEqual([
      ['Round', '8 loops', 'open'],
      ['Work', '', 'none'],
      ['Rest', '', 'none'],
      ['Set break', '', 'none'],
    ]);
  });

  it('opens a later group in the task of the current step, closes it when you press it, and closes the task that is over', () => {
    const tabata = toTabata(8, { work: 0, rest: 0 });
    const [work, rest, setBreak] = tabata.steps;
    const steps = [setBreak, work, rest].flatMap(step => (step === undefined ? [] : [step]));
    const groups = tabata.groups.map(group => ({ ...group, position: 1 }));
    const workout = { ...tabata, steps, groups };
    const routine = toRoutine('Morning routine', [toTask('Shower', 60), workout]);
    const runSteps = toRunSteps(routine, newYorkHistory, now);

    const atFirst = toRunOutline({ steps: runSteps, currentIndex: 1 }, new Set());
    const groupKey = atFirst.find(line => line.name === 'Round')?.key ?? '';
    const pressed = toRunOutline({ steps: runSteps, currentIndex: 1 }, new Set([groupKey]));

    expect(toRows(atFirst)).toEqual([
      ['Shower', '1 step', 'closed'],
      ['Tabata', '3 steps', 'keptOpen'],
      ['Set break', '', 'none'],
      ['Round', '8 loops', 'open'],
      ['Work', '', 'none'],
      ['Rest', '', 'none'],
    ]);
    expect(toRows(pressed).slice(3)).toEqual([['Round', '8 loops', 'closed']]);
  });

  it('shows the loop of the current step, every loop of a done step, and the number of loops of a later step', () => {
    const task = toTask('Workout', 60);
    const [step] = task.steps;
    const names = ['Squats', 'Push-ups', 'Lunges'];
    const loopedSteps =
      step === undefined
        ? []
        : names.map(title => ({ ...step, id: title, title, loopCount: 3, estimateSeconds: 60 }));
    const routine = toRoutine('Morning routine', [{ ...task, steps: loopedSteps }]);
    const steps = toRunSteps(routine, newYorkHistory, now);

    const lines = toRunOutline({ steps, currentIndex: 4 }, new Set());

    expect(lines.map(line => [line.name, line.detail, line.phase])).toEqual([
      ['Workout', '3 steps', 'left'],
      ['Squats', '3 of 3', 'done'],
      ['Push-ups', 'loop 2 of 3', 'current'],
      ['Lunges', '3 loops', 'left'],
    ]);
  });

  it('shows two different routines named "Stretch" as two lines', () => {
    const tabata = toTabata(1, { work: 0, rest: 0 });
    const neck = { ...toRoutine('Stretch', [{ ...tabata, id: 'neck', title: 'Neck' }]), id: 'a' };
    const legs = { ...toRoutine('Stretch', [{ ...tabata, id: 'legs', title: 'Legs' }]), id: 'b' };
    const entries = [
      { id: 'first', routine: neck },
      { id: 'second', routine: legs },
    ];
    const routine = { ...toRoutine('Evening routine', []), entries };
    const steps = toRunSteps(routine, newYorkHistory, now);

    const lines = toRunOutline({ steps, currentIndex: 0 }, new Set());

    const topLines = lines.filter(line => line.kind === 'routine' || line.kind === 'task');
    expect(topLines.map(line => [line.depth, line.name, line.fold])).toEqual([
      [0, 'Stretch', 'keptOpen'],
      [1, 'Neck', 'keptOpen'],
      [0, 'Stretch', 'closed'],
    ]);
  });

  it('keeps "Round" open at 2 of 2 and marks it done once the run is at "Set break"', () => {
    const routine = toRoutine('Morning routine', [toTabata(2, { work: 0, rest: 0 })]);
    const steps = toRunSteps(routine, newYorkHistory, now);

    const lines = toRunOutline({ steps, currentIndex: 4 }, new Set());

    expect(lines.slice(1).map(line => [line.name, line.detail, line.phase, line.fold])).toEqual([
      ['Round', '2 of 2', 'done', 'open'],
      ['Work', '', 'done', 'none'],
      ['Rest', '', 'done', 'none'],
      ['Set break', '', 'current', 'none'],
    ]);
  });
});

describe('the round and the loop under the name of the current step', () => {
  it('shows the round, the loop, both with the round first, or nothing', () => {
    const tabata = toTabata(8, { work: 2, rest: 2 });
    const looped = tabata.steps.map(step => ({ ...step, loopCount: 3 }));
    const once = toTabata(1, { work: 0, rest: 0 });
    const tasks = [tabata, { ...tabata, steps: looped }, once];

    const places = tasks.map(task => {
      const steps = toRunSteps(toRoutine('Morning routine', [task]), newYorkHistory, now);
      const shown = [...steps.slice(0, 1), ...steps.slice(-1)];
      return shown.map(toRunPlace);
    });

    expect(places).toEqual([
      [
        { groupName: 'Round', positionText: '3 of 8' },
        { groupName: '', positionText: '' },
      ],
      [
        { groupName: 'Round', positionText: '3 of 8, Loop 1 of 3' },
        { groupName: '', positionText: 'Loop 3 of 3' },
      ],
      [
        { groupName: '', positionText: '' },
        { groupName: '', positionText: '' },
      ],
    ]);
  });
});
