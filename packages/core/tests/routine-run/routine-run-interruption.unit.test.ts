import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toRoutineRunState } from '../../src/routine-run/routine-run';
import { toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import { startRun, toMarkedDone } from '../_fixtures/routine-run/routine-run';

const MINUTE = 60 * 1000;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-16T07:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('run interruption', () => {
  it('pauses and keeps the remaining time', async () => {
    const actor = startRun(
      [toTask('Pack gym bag', 5 * 60)],
      toMarkedDone(toTask('Pack gym bag', 5 * 60))
    );
    await vi.advanceTimersByTimeAsync(0);

    await vi.advanceTimersByTimeAsync(3 * MINUTE);
    actor.send({ type: 'pauseToggled' });
    const paused = toRoutineRunState(actor.getSnapshot());

    expect(paused.phase).toBe('paused');
    expect(paused.pausedLeft).toBe(2 * MINUTE);
    actor.stop();
  });

  it('resumes from the paused time', async () => {
    const actor = startRun(
      [toTask('Pack gym bag', 5 * 60)],
      toMarkedDone(toTask('Pack gym bag', 5 * 60))
    );
    await vi.advanceTimersByTimeAsync(0);
    await vi.advanceTimersByTimeAsync(3 * MINUTE);
    actor.send({ type: 'pauseToggled' });
    await vi.advanceTimersByTimeAsync(2 * MINUTE);
    actor.send({ type: 'pauseToggled' });
    const running = toRoutineRunState(actor.getSnapshot());

    expect(running.phase).toBe('running');
    expect(running.currentEndsAt - Date.now()).toBe(2 * MINUTE);
    actor.stop();
  });

  it('stops a paused run and records the interrupted stretch', async () => {
    const interruptStep = vi
      .fn()
      .mockResolvedValue({ type: 'interrupted', task: toTask('Pack gym bag', 5 * 60) });
    const markStepDone = toMarkedDone(toTask('Pack gym bag', 5 * 60));
    const { createActor } = await import('xstate');
    const { createRoutineRunMachine } = await import('../../src/routine-run/routine-run');
    const { toRoutine } = await import('../_fixtures/routine-editor/ready-routine-editor');
    const routine = toRoutine('Morning routine', [toTask('Pack gym bag', 5 * 60)]);
    const machine = createRoutineRunMachine(
      {
        routineApi: {
          getRoutine: vi.fn().mockResolvedValue({ type: 'loaded', routine }),
          pauseRun: vi.fn().mockResolvedValue({}),
          resumeRun: vi.fn().mockResolvedValue({}),
        },
        taskApi: { markStepDone, interruptStep },
        dayAndTimeApi: { listDayAndTimeHistory: vi.fn().mockResolvedValue([]) },
        runLogApi: {
          recordRunStart: vi.fn().mockResolvedValue(undefined),
          recordRunEnd: vi.fn().mockResolvedValue(undefined),
        },
      },
      { now: () => new Date() }
    );
    const actor = createActor(machine, {
      input: {
        runId: '7b0f5d36-3c1f-4a2e-9d8b-5f6e1c2a3b4d',
        routineId: routine.id,
        deviceTimeZone: 'America/New_York',
      },
    });
    actor.start();
    await vi.advanceTimersByTimeAsync(0);
    await vi.advanceTimersByTimeAsync(3 * MINUTE);
    actor.send({ type: 'pauseToggled' });
    actor.send({ type: 'stopConfirmed' });
    await vi.advanceTimersByTimeAsync(0);

    const entry = routine.entries[0];
    const task = entry && 'task' in entry ? entry.task : undefined;
    expect(interruptStep).toHaveBeenCalledWith(
      {
        id: task?.id ?? '',
        stepId: task?.steps[0]?.id ?? '',
        timeSpentSeconds: 180,
        routineId: routine.id,
        runId: '7b0f5d36-3c1f-4a2e-9d8b-5f6e1c2a3b4d',
        routineName: 'Morning routine',
        completedSteps: 0,
      },
      expect.any(AbortSignal)
    );
    expect(toRoutineRunState(actor.getSnapshot()).phase).toBe('stopped');
    actor.stop();
  });
});
