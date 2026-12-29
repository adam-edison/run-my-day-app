import { describe, expect, it } from 'vitest';

import { toRunPlan } from '../../src/routine-run/run-plan.helpers';
import { toRoutine, toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import { newYorkHistory } from '../_fixtures/routine-run/routine-run';

describe('the next run after a stopped run', () => {
  it('starts Clean kitchen at Floor once Dishes and Counters are done', () => {
    const kitchen = toTask('Clean kitchen', 600);
    const [step] = kitchen.steps;
    const base = step ?? {
      loopCount: 1,
      waitForDone: false,
      groupId: null,
      finishedRounds: 0,
      finishedLoops: 0,
    };
    const dishes = { ...base, id: 'dishes', title: 'Dishes', estimateSeconds: 600 };
    const counters = { ...base, id: 'counters', title: 'Counters', estimateSeconds: 300 };
    const floor = { ...base, id: 'floor', title: 'Floor', estimateSeconds: 600 };
    const steps = [
      { ...dishes, status: 'done' as const, timeSpentSeconds: 600 },
      { ...counters, status: 'done' as const, timeSpentSeconds: 300 },
      { ...floor, status: 'ready' as const, timeSpentSeconds: null },
    ];
    const routine = toRoutine('Cleaning', [{ ...kitchen, steps }]);

    const runSteps = toRunPlan(
      { type: 'routine', routine },
      newYorkHistory,
      '2026-12-16T12:00:00.000Z'
    ).steps;

    expect(runSteps.map(runStep => [runStep.stepTitle, runStep.estimateSeconds])).toEqual([
      ['Floor', 600],
    ]);
  });

  it('starts Morning routine at Pack gym bag with its full 5 min, then Vitamins, when Shower is done and due tomorrow', () => {
    const today = { due: { date: '2026-12-16', time: null, isOptional: false } };
    const tomorrow = { due: { date: '2026-12-17', time: null, isOptional: false } };
    const shower = { ...toTask('Shower', 300), ...tomorrow };
    const packGymBag = { ...toTask('Pack gym bag', 300), ...today };
    const vitamins = { ...toTask('Vitamins', 300), ...today };
    const routine = toRoutine('Morning routine', [shower, packGymBag, vitamins]);

    const runSteps = toRunPlan(
      { type: 'routine', routine },
      newYorkHistory,
      '2026-12-16T12:20:00.000Z'
    ).steps;

    expect(runSteps.map(runStep => [runStep.taskTitle, runStep.estimateSeconds])).toEqual([
      ['Pack gym bag', 300],
      ['Vitamins', 300],
    ]);
  });
});
