import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toRoutineRunState } from '../../src/routine-run/routine-run';
import { toRunPlan } from '../../src/routine-run/run-plan.helpers';
import { toRoutine } from '../_fixtures/routine-editor/ready-routine-editor';
import { completeByHand, startChangeableRun } from '../_fixtures/routine-run/changeable-run';
import { newYorkHistory } from '../_fixtures/routine-run/routine-run';
import { toTabata } from '../_fixtures/routine-run/tabata';

const repeat = {
  type: 'dueDates' as const,
  ifMissed: 'oweAll' as const,
  rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
  ends: { type: 'never' as const },
};
const due = { date: '2026-12-01', time: null, isOptional: false };

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-01T13:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('a task changed during its run', () => {
  it.each([3, 10])(
    'plays 8 rounds and completes Tabata once, due Dec 2, when "Round" changes from 8 to %i loops during round 3',
    async loopCount => {
      const tabata = { ...toTabata(8, { work: 0, rest: 0 }), due, repeat };
      const run = startChangeableRun(tabata);
      await run.finishSteps(4);

      const groups = tabata.groups.map(group => ({ ...group, loopCount }));
      run.saved.task = { ...run.saved.task, groups };
      await run.finishSteps(12);
      const beforeSetBreak = run.saved.task;
      await run.finishSteps(1);

      expect(beforeSetBreak).toMatchObject({ status: 'ready', due: { date: '2026-12-01' } });
      expect(beforeSetBreak.steps.map(step => step.finishedRounds)).toEqual([8, 8, 0]);
      expect(run.saved.task).toMatchObject({
        status: 'ready',
        due: { date: '2026-12-02' },
        completionCount: 1,
        groups: [{ loopCount }],
        steps: [{ finishedRounds: 0 }, { finishedRounds: 0 }, { finishedRounds: 0 }],
      });
      expect(toRoutineRunState(run.actor.getSnapshot())).toMatchObject({
        phase: 'complete',
        notes: [],
      });
      run.actor.stop();
    }
  );

  it("completes the task after the run's 4 loops when a step changes from 4 to 2 loops after loop 1", async () => {
    const tabata = toTabata(1, { work: 0, rest: 0 });
    const steps = tabata.steps
      .filter(step => step.id === 'break')
      .map(step => ({ ...step, loopCount: 4 }));
    const run = startChangeableRun({ ...tabata, groups: [], steps });
    await run.finishSteps(1);

    const changed = run.saved.task.steps.map(step => ({ ...step, loopCount: 2 }));
    run.saved.task = { ...run.saved.task, steps: changed };
    await run.finishSteps(2);
    const afterLoop3 = run.saved.task.status;
    await run.finishSteps(1);

    expect(afterLoop3).toBe('ready');
    expect(run.saved.task).toMatchObject({ status: 'done', completionCount: 1 });
    run.actor.stop();
  });

  it('completes Tabata without "Stretch" when "Stretch" is added during the run', async () => {
    const tabata = { ...toTabata(2, { work: 0, rest: 0 }), due, repeat };
    const run = startChangeableRun(tabata);
    await run.finishSteps(1);

    const added = tabata.steps
      .filter(step => step.id === 'break')
      .map(step => ({ ...step, id: 'stretch', title: 'Stretch' }));
    run.saved.task = { ...run.saved.task, steps: [...run.saved.task.steps, ...added] };
    await run.finishSteps(4);

    expect(run.saved.task).toMatchObject({ due: { date: '2026-12-02' }, completionCount: 1 });
    expect(toRoutineRunState(run.actor.getSnapshot()).phase).toBe('complete');
    run.actor.stop();
  });

  it('leaves "Stretch" Ready in the Done task when the task does not repeat', async () => {
    const tabata = toTabata(1, { work: 0, rest: 0 });
    const run = startChangeableRun(tabata);

    const added = tabata.steps
      .filter(step => step.id === 'break')
      .map(step => ({ ...step, id: 'stretch', title: 'Stretch' }));
    run.saved.task = { ...run.saved.task, steps: [...run.saved.task.steps, ...added] };
    await run.finishSteps(3);

    expect(run.saved.task.status).toBe('done');
    expect(run.saved.task.steps.map(step => step.status)).toEqual([
      'done',
      'done',
      'done',
      'ready',
    ]);
    run.actor.stop();
  });

  it('completes Tabata when its last step is deleted during the run', async () => {
    const run = startChangeableRun({ ...toTabata(2, { work: 0, rest: 0 }), due, repeat });
    await run.finishSteps(1);

    const kept = run.saved.task.steps.filter(step => step.id !== 'break');
    run.saved.task = { ...run.saved.task, steps: kept };
    await run.finishSteps(4);

    expect(run.saved.task).toMatchObject({ due: { date: '2026-12-02' }, completionCount: 1 });
    run.actor.stop();
  });

  it('keeps Tabata due Dec 2 with no finished loops when it is completed by hand in round 2', async () => {
    const run = startChangeableRun({ ...toTabata(8, { work: 0, rest: 0 }), due, repeat });
    await run.finishSteps(2);

    run.saved.task = completeByHand(run.saved.task);
    await run.finishSteps(15);

    expect(run.saved.task).toMatchObject({
      status: 'ready',
      due: { date: '2026-12-02' },
      completionCount: 1,
      steps: [{ finishedRounds: 0 }, { finishedRounds: 0 }, { finishedRounds: 0 }],
    });
    expect(toRoutineRunState(run.actor.getSnapshot())).toMatchObject({
      phase: 'complete',
      notes: [],
    });
    run.actor.stop();
  });

  it('adds no note when a task that does not repeat is completed by hand during the run', async () => {
    const run = startChangeableRun(toTabata(2, { work: 0, rest: 0 }));
    await run.finishSteps(1);

    run.saved.task = completeByHand(run.saved.task);
    await run.finishSteps(4);

    expect(run.saved.task).toMatchObject({ status: 'done', completionCount: 1 });
    expect(toRoutineRunState(run.actor.getSnapshot()).notes).toEqual([]);
    run.actor.stop();
  });

  it('keeps 5 finished rounds after a stop, and has only "Set break" left for the next run with 3 loops', async () => {
    const tabata = toTabata(8, { work: 0, rest: 0 });
    const run = startChangeableRun(tabata);
    await run.finishSteps(4);
    const groups = tabata.groups.map(group => ({ ...group, loopCount: 3 }));
    run.saved.task = { ...run.saved.task, groups };
    await run.finishSteps(6);

    run.actor.send({ type: 'paused' });
    run.actor.send({ type: 'stopConfirmed' });
    const now = new Date().toISOString();
    const routine = toRoutine('Morning routine', [run.saved.task]);
    const nextSteps = toRunPlan({ type: 'routine', routine }, newYorkHistory, now).steps;
    const nextSaves = toRunPlan({ type: 'routine', routine }, newYorkHistory, now).saves;

    expect(run.saved.task.steps.map(step => step.finishedRounds)).toEqual([5, 5, 0]);
    expect(nextSteps.map(step => step.stepTitle)).toEqual(['Set break']);
    expect(nextSaves.map(save => save.request.run?.isLastOfTask)).toEqual([false, false]);
    run.actor.stop();
  });

  it('completes a task at the start of a run when none of its steps has a loop left', async () => {
    const tabata = toTabata(2, { work: 3, rest: 3 });
    const steps = tabata.steps.filter(step => step.id !== 'break');
    const run = startChangeableRun({ ...tabata, steps, due, repeat });

    await vi.advanceTimersByTimeAsync(0);

    expect(run.saved.task).toMatchObject({ due: { date: '2026-12-02' }, completionCount: 1 });
    expect(toRoutineRunState(run.actor.getSnapshot()).phase).toBe('complete');
    run.actor.stop();
  });
});
