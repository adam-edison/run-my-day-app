import { describe, expect, it } from 'vitest';

import { toRunSteps } from '../../src/routine-run/run-plan.helpers';
import { toRoutine, toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import { newYorkHistory, toInterruptedTask } from '../_fixtures/routine-run/routine-run';

describe('the next run after a stopped run', () => {
  it('starts Clean kitchen at Floor once Dishes and Counters are done', () => {
    const kitchen = toTask('Clean kitchen', 600);
    const [step] = kitchen.steps;
    const base = step ?? { loopCount: 1, waitForDone: false };
    const dishes = { ...base, id: 'dishes', title: 'Dishes', estimateSeconds: 600 };
    const counters = { ...base, id: 'counters', title: 'Counters', estimateSeconds: 300 };
    const floor = { ...base, id: 'floor', title: 'Floor', estimateSeconds: 600 };
    const steps = [
      { ...dishes, status: 'done' as const, timeSpentSeconds: 600 },
      { ...counters, status: 'done' as const, timeSpentSeconds: 300 },
      { ...floor, status: 'ready' as const, timeSpentSeconds: null },
    ];
    const routine = toRoutine('Cleaning', [{ ...kitchen, steps }]);

    const runSteps = toRunSteps(routine, newYorkHistory, '2026-12-16T12:00:00.000Z');

    expect(runSteps.map(runStep => [runStep.stepTitle, runStep.estimateSeconds])).toEqual([
      ['Floor', 600],
    ]);
  });

  it('starts Morning routine at the interrupted Pack gym bag with 3 of 5 min elapsed, then Vitamins', () => {
    const shower = { ...toTask('Shower', 600), status: 'done' as const };
    const packGymBag = toInterruptedTask(toTask('Pack gym bag', 300), 180);
    const routine = toRoutine('Morning routine', [shower, packGymBag, toTask('Vitamins', 120)]);

    const runSteps = toRunSteps(routine, newYorkHistory, '2026-12-16T12:00:00.000Z');

    expect(
      runSteps.map(({ taskTitle, estimateSeconds, elapsedSeconds }) => [
        taskTitle,
        estimateSeconds,
        elapsedSeconds,
      ])
    ).toEqual([
      ['Pack gym bag', 300, 180],
      ['Vitamins', 120, 0],
    ]);
  });
});
