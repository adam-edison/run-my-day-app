import { describe, expect, it } from 'vitest';

import { toRunPlan } from '../../src/routine-run/run-plan.helpers';
import { toStepDone, toStepInterrupted, toStepReady, toTaskUpdate } from '../../src/task/task';
import { toRoutine } from '../_fixtures/routine-editor/ready-routine-editor';
import { newYorkHistory } from '../_fixtures/routine-run/routine-run';
import { toTabata } from '../_fixtures/routine-run/tabata';
import { toCleanKitchen } from '../_fixtures/task/task-completion';

const dishesId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e01';
const now = '2026-12-17T08:00:00.000Z';

describe('an interrupted step', () => {
  it('keeps its elapsed time of 1 min, and leaves the other steps and the task as they were', () => {
    const task = toCleanKitchen({ status: 'started' });

    const result = toStepInterrupted(task, {
      id: task.id,
      stepId: dishesId,
      elapsedSeconds: 60,
      completionCount: 0,
    });

    expect(result).toMatchObject({
      type: 'progress',
      status: 'started',
      steps: [
        { title: 'Dishes', status: 'interrupted', elapsedSeconds: 60, timeSpentSeconds: null },
        { title: 'Floor', status: 'ready' },
      ],
    });
  });

  it('keeps its elapsed time when you change its estimate to 30 s', () => {
    const task = toCleanKitchen();
    const [dishes, floor] = task.steps;
    const interrupted = { ...dishes!, status: 'interrupted' as const, elapsedSeconds: 60 };
    const before = { ...task, steps: [interrupted, floor!] };
    const { id, title, priority, notes, groups, due, repeat } = before;
    const labels = { categoryId: null, tagIds: [] };
    const { id: stepId, title: stepTitle, groupId } = interrupted;
    const steps = [
      { id: stepId, title: stepTitle, estimateSeconds: 30, groupId },
      { id: floor!.id, title: floor!.title, estimateSeconds: 300, groupId: null },
    ];

    const result = toTaskUpdate(
      before,
      { id, title, ...labels, priority, notes, groups, steps, due, repeat, editEventId: null },
      { previousRepeat: null, history: newYorkHistory, now }
    );

    expect(result).toMatchObject({
      type: 'update',
      update: { steps: [{ estimateSeconds: 30, status: 'interrupted', elapsedSeconds: 60 }, {}] },
    });
  });

  it('keeps its elapsed time when you move it into a group', () => {
    const task = toCleanKitchen();
    const [dishes, floor] = task.steps;
    const interrupted = { ...dishes!, status: 'interrupted' as const, elapsedSeconds: 60 };
    const before = { ...task, steps: [interrupted, floor!] };
    const { id, title, priority, notes, due, repeat } = before;
    const labels = { categoryId: null, tagIds: [] };
    const groupId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e09';
    const groups = [{ id: groupId, name: 'Round', loopCount: 2, position: 0 }];
    const steps = before.steps.map(step => ({
      id: step.id,
      title: step.title,
      estimateSeconds: step.estimateSeconds,
      groupId,
    }));

    const result = toTaskUpdate(
      before,
      { id, title, ...labels, priority, notes, groups, steps, due, repeat, editEventId: null },
      { previousRepeat: null, history: newYorkHistory, now }
    );

    expect(result).toMatchObject({
      type: 'update',
      update: { steps: [{ status: 'interrupted', elapsedSeconds: 60 }, { status: 'ready' }] },
    });
  });

  it('is done with no elapsed time left after its last loop', () => {
    const task = toCleanKitchen();
    const [dishes, floor] = task.steps;
    const interrupted = { ...dishes!, status: 'interrupted' as const, elapsedSeconds: 720 };

    const result = toStepDone(
      { ...task, steps: [interrupted, floor!] },
      { id: task.id, stepId: dishesId, timeSpentSeconds: 1860 }
    );
    const steps = result.type === 'progress' ? result.steps : [];

    expect(steps[0]).toMatchObject({ status: 'done', timeSpentSeconds: 1860 });
    expect(steps[0]?.elapsedSeconds).toBeUndefined();
  });

  it('goes back to Ready with no elapsed time when you set it to Ready', () => {
    const task = toCleanKitchen();
    const [dishes, floor] = task.steps;
    const interrupted = { ...dishes!, status: 'interrupted' as const, elapsedSeconds: 60 };

    const result = toStepReady({ ...task, steps: [interrupted, floor!] }, { stepId: dishesId });
    const steps = result.type === 'progress' ? result.steps : [];

    expect(steps[0]?.status).toBe('ready');
    expect(steps[0]?.elapsedSeconds).toBeUndefined();
  });

  it('stays done when it was finished somewhere else before its block ended', () => {
    const task = toCleanKitchen();
    const [dishes, floor] = task.steps;
    const done = { ...dishes!, status: 'done' as const, timeSpentSeconds: 720 };

    const result = toStepInterrupted(
      { ...task, steps: [done, floor!] },
      { id: task.id, stepId: dishesId, elapsedSeconds: 60, completionCount: 0 }
    );

    expect(result).toEqual({ type: 'unchanged' });
  });

  it('changes nothing when the recurring task completed after the run started', () => {
    const task = toCleanKitchen({ completionCount: 1 });

    const result = toStepInterrupted(task, {
      id: task.id,
      stepId: dishesId,
      elapsedSeconds: 60,
      completionCount: 0,
    });

    expect(result).toEqual({ type: 'unchanged' });
  });

  it('gives its elapsed time only to the loop that was interrupted', () => {
    const tabata = toTabata(4, { work: 1, rest: 1 });
    const steps = tabata.steps.map(step =>
      step.id === 'work' ? { ...step, status: 'interrupted' as const, elapsedSeconds: 8 } : step
    );
    const routine = toRoutine('Morning routine', [{ ...tabata, steps }]);

    const { steps: runSteps } = toRunPlan({ type: 'routine', routine }, newYorkHistory, now);

    expect(
      runSteps.map(step => [step.stepTitle, step.groups[0]?.roundNumber, step.elapsedSeconds])
    ).toEqual([
      ['Work', 2, 8],
      ['Rest', 2, 0],
      ['Work', 3, 0],
      ['Rest', 3, 0],
      ['Work', 4, 0],
      ['Rest', 4, 0],
      ['Set break', undefined, 0],
    ]);
  });
});
