import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toRoutineRunState } from '../../src/routine-run/routine-run';
import { toRunSteps } from '../../src/routine-run/run-plan.helpers';
import { toRunEndText } from '../../src/routine-run/run-time.helpers';
import { interruptStep, markStepDone } from '../../src/task/task-progress.helpers';
import { toRoutine, toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import { newYorkHistory, startRun, toMarkedDone } from '../_fixtures/routine-run/routine-run';

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-16T12:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('resumed run scenarios', () => {
  it('resumes a stopped Morning routine at the interrupted step with remaining time', () => {
    const shower = toTask('Shower', 10 * 60);
    const pack = toTask('Pack gym bag', 5 * 60);
    const vitamins = toTask('Vitamins', 2 * 60);
    const showerStep = shower.steps[0];
    const packStep = pack.steps[0];
    if (!showerStep || !packStep) {
      throw new Error('missing steps');
    }
    const doneShower = {
      ...shower,
      steps: [{ ...showerStep, status: 'done' as const, timeSpentSeconds: 600 }],
      status: 'done' as const,
    };
    const interruptedPack = {
      ...pack,
      steps: [{ ...packStep, status: 'interrupted' as const, timeSpentSeconds: 180 }],
      status: 'started' as const,
    };

    const routine = toRoutine('Morning routine', [doneShower, interruptedPack, vitamins]);
    const steps = toRunSteps(routine, newYorkHistory, '2026-12-16T12:20:00.000Z');

    expect(steps.map(step => [step.taskTitle, step.estimateSeconds])).toEqual([
      ['Pack gym bag', 120],
      ['Vitamins', 120],
    ]);
  });

  it('records total real time when a resumed step is confirmed done', () => {
    const pack = toTask('Pack gym bag', 5 * 60);
    const stepId = pack.steps[0]?.id ?? '';
    const interrupted = interruptStep(pack.steps, stepId, 180);
    const done = markStepDone(interrupted, stepId, 60);

    expect(done[0]).toMatchObject({ status: 'done', timeSpentSeconds: 240 });
  });

  it('resumes Write report with 18 minutes left and records 30 minutes total', () => {
    const draft = toTask('Draft', 30 * 60);
    const stepId = draft.steps[0]?.id ?? '';
    const interrupted = interruptStep(draft.steps, stepId, 12 * 60);
    const routine = toRoutine('Writing', [{ ...draft, steps: interrupted, status: 'started' }]);
    const steps = toRunSteps(routine, newYorkHistory, '2026-12-16T12:00:00.000Z');
    const done = markStepDone(interrupted, stepId, 18 * 60);

    expect(steps[0]?.estimateSeconds).toBe(18 * 60);
    expect(done[0]?.timeSpentSeconds).toBe(30 * 60);
  });

  it('starts Clean kitchen at Floor after Dishes and Counters are done', () => {
    const clean = toTask('Clean kitchen', 25 * 60);
    const step = clean.steps[0];
    if (!step) {
      throw new Error('missing step');
    }
    const steps = [
      {
        ...step,
        id: 'd',
        title: 'Dishes',
        estimateSeconds: 600,
        status: 'done' as const,
        timeSpentSeconds: 600,
      },
      {
        ...step,
        id: 'c',
        title: 'Counters',
        estimateSeconds: 300,
        status: 'done' as const,
        timeSpentSeconds: 300,
      },
      {
        ...step,
        id: 'f',
        title: 'Floor',
        estimateSeconds: 600,
        status: 'ready' as const,
        timeSpentSeconds: null,
      },
    ];
    const routine = toRoutine('Cleaning', [{ ...clean, steps, status: 'started' as const }]);

    const runSteps = toRunSteps(routine, newYorkHistory, '2026-12-16T12:00:00.000Z');

    expect(runSteps.map(s => [s.stepTitle, s.estimateSeconds])).toEqual([['Floor', 600]]);
  });

  it('keeps one interrupted row per stretch and total real time on final done', () => {
    const stretch = toTask('Stretch', 10 * 60);
    const stepId = stretch.steps[0]?.id ?? '';
    const first = interruptStep(stretch.steps, stepId, 120);
    const second = interruptStep(first, stepId, 180);
    const done = markStepDone(second, stepId, 60);

    expect(first[0]).toMatchObject({ status: 'interrupted', timeSpentSeconds: 120 });
    expect(second[0]).toMatchObject({ status: 'interrupted', timeSpentSeconds: 300 });
    expect(done[0]).toMatchObject({ status: 'done', timeSpentSeconds: 360 });
  });

  it('ends 2 minutes from now for a resumed 2-minute remainder', () => {
    const state = {
      steps: [
        {
          taskId: 't',
          taskTitle: 'Pack gym bag',
          stepId: 's',
          stepTitle: 'Pack gym bag',
          estimateSeconds: 120,
          totalEstimateSeconds: 300,
          timeSpentSeconds: 180,
          waitForDone: false,
        },
      ],
      currentIndex: 0,
      currentEndsAt: Date.parse('2026-12-16T12:02:00.000Z'),
      timeZone: 'America/New_York',
      pausedLeft: null,
    };

    const text = toRunEndText(state, Date.parse('2026-12-16T12:00:00.000Z'));

    expect(text).toBe('07:02');
  });

  it('can pause and stop a run with no end time', async () => {
    const task = toTask('Stretch', 5 * 60);
    const actor = startRun([task], toMarkedDone(task));
    await vi.advanceTimersByTimeAsync(0);
    actor.send({ type: 'pauseToggled' });
    const paused = toRoutineRunState(actor.getSnapshot());
    actor.send({ type: 'stopConfirmed' });
    await vi.advanceTimersByTimeAsync(0);
    const stopped = toRoutineRunState(actor.getSnapshot());

    expect(paused.phase).toBe('paused');
    expect(stopped.phase).toBe('stopped');
    actor.stop();
  });
});
