import { toTabata, toTexts } from '../_fixtures/routine-run/tabata';
import { describe, expect, it } from 'vitest';

import { toRunOutline } from '../../src/routine-run/run-outline.helpers';
import { toLooplessStepSaves, toRunSteps } from '../../src/routine-run/run-plan.helpers';
import { toRoutine } from '../_fixtures/routine-editor/ready-routine-editor';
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

describe('the outline of a run with loops', () => {
  it('shows "Round" once at round 3 of 8, with "Work" done and "Rest" current', () => {
    const circuit = toRoutine('Circuit', [toTabata(8, { work: 3, rest: 2 })]);
    const routine = toRoutine('Morning routine', [circuit]);
    const steps = toRunSteps(routine, newYorkHistory, now);

    const lines = toRunOutline({ routineName: 'Morning routine', steps, currentIndex: 0 });

    expect(lines.map(line => [line.depth, line.name, line.position, line.phase])).toEqual([
      [0, 'Morning routine', null, 'left'],
      [1, 'Circuit', null, 'left'],
      [2, 'Tabata', null, 'left'],
      [3, 'Round', '3 of 8', 'left'],
      [4, 'Work', null, 'done'],
      [4, 'Rest', null, 'current'],
      [3, 'Set break', null, 'left'],
    ]);
    expect(lines.find(line => line.name === 'Round')?.estimateSeconds).toBe(240);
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

    const lines = toRunOutline({ routineName: 'Evening routine', steps, currentIndex: 0 });

    const topLines = lines.filter(line => line.kind === 'routine' || line.kind === 'task');
    expect(topLines.map(line => [line.depth, line.name])).toEqual([
      [0, 'Evening routine'],
      [1, 'Stretch'],
      [2, 'Neck'],
      [1, 'Stretch'],
      [2, 'Legs'],
    ]);
  });

  it('shows "Round" done at 2 of 2 once the run is at "Set break"', () => {
    const routine = toRoutine('Morning routine', [toTabata(2, { work: 0, rest: 0 })]);
    const steps = toRunSteps(routine, newYorkHistory, now);

    const lines = toRunOutline({ routineName: 'Morning routine', steps, currentIndex: 4 });

    expect(lines.slice(2).map(line => [line.name, line.position, line.phase])).toEqual([
      ['Round', '2 of 2', 'done'],
      ['Work', null, 'done'],
      ['Rest', null, 'done'],
      ['Set break', null, 'current'],
    ]);
  });
});
