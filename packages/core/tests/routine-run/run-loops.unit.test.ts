import { toTabata, toTexts } from '../_fixtures/routine-run/tabata';
import { describe, expect, it } from 'vitest';

import { toRunPlan } from '../../src/routine-run/run-plan.helpers';
import { toRoutine } from '../_fixtures/routine-editor/ready-routine-editor';
import { newYorkHistory } from '../_fixtures/routine-run/routine-run';

const now = '2026-12-16T12:00:00.000Z';

describe('a run that plays loops', () => {
  it('plays every item of the group in order in each round, then the next step', () => {
    const routine = toRoutine('Morning routine', [toTabata(2, { work: 0, rest: 0 })]);

    const steps = toRunPlan({ type: 'routine', routine }, newYorkHistory, now).steps;

    expect(toTexts(steps)).toEqual(['Work 1/2', 'Rest 1/2', 'Work 2/2', 'Rest 2/2', 'Set break']);
  });

  it("plays each of a step's own loops inside every round", () => {
    const tabata = toTabata(2, { work: 0, rest: 0 });
    const [work] = tabata.steps;
    const steps = work === undefined ? [] : [{ ...work, loopCount: 3 }];
    const routine = toRoutine('Morning routine', [{ ...tabata, steps }]);

    const runSteps = toRunPlan({ type: 'routine', routine }, newYorkHistory, now).steps;

    expect(runSteps.map(step => [step.groups[0]?.roundNumber, step.loopNumber])).toEqual([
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

    const steps = toRunPlan({ type: 'routine', routine }, newYorkHistory, now).steps;

    expect(toTexts(steps).slice(0, 3)).toEqual(['Rest 3/8', 'Work 4/8', 'Rest 4/8']);
    expect(steps[0]?.estimateSeconds).toBe(10);
  });

  it('ends after round 5, after round 3, and before the group when "Round" changes to 5, 3, and 2', () => {
    const plays = [5, 3, 2].map(loopCount => {
      const routine = toRoutine('Morning routine', [toTabata(loopCount, { work: 3, rest: 2 })]);
      return toTexts(toRunPlan({ type: 'routine', routine }, newYorkHistory, now).steps);
    });

    expect(plays).toEqual([
      ['Rest 3/5', 'Work 4/5', 'Rest 4/5', 'Work 5/5', 'Rest 5/5', 'Set break'],
      ['Rest 3/3', 'Set break'],
      ['Set break'],
    ]);
  });

  it('completes the steps with no loops left when the run starts', () => {
    const routine = toRoutine('Morning routine', [toTabata(2, { work: 3, rest: 2 })]);

    const saves = toRunPlan({ type: 'routine', routine }, newYorkHistory, now).saves;

    expect(saves.map(save => [save.stepTitle, save.request.timeSpentSeconds])).toEqual([
      ['Work', null],
      ['Rest', null],
    ]);
  });

  it('skips an empty group', () => {
    const tabata = toTabata(8, { work: 0, rest: 0 });
    const steps = tabata.steps.filter(step => step.groupId === null);
    const routine = toRoutine('Morning routine', [{ ...tabata, steps }]);

    expect(toTexts(toRunPlan({ type: 'routine', routine }, newYorkHistory, now).steps)).toEqual([
      'Set break',
    ]);
  });
});
