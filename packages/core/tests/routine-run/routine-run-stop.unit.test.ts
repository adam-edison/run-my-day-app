import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toRoutineRunState } from '../../src/routine-run/routine-run';
import { toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import { startStoppableRun } from '../_fixtures/routine-run/routine-run';

const SECOND = 1000;
const MINUTE = 60 * SECOND;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-16T12:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('stopping a run', () => {
  it('stops Morning routine in Pack gym bag at 3 of 5 min: Shower saved as done, nothing saved for Pack gym bag, run incomplete', async () => {
    const shower = toTask('Shower', 10 * 60);
    const packGymBag = toTask('Pack gym bag', 5 * 60);
    const vitamins = toTask('Vitamins', 2 * 60);
    const run = startStoppableRun([shower, packGymBag, vitamins]);
    await vi.advanceTimersByTimeAsync(13 * MINUTE);

    run.actor.send({ type: 'paused' });
    await vi.advanceTimersByTimeAsync(MINUTE);
    run.actor.send({ type: 'stopConfirmed' });
    await vi.advanceTimersByTimeAsync(10 * MINUTE);

    expect(toRoutineRunState(run.actor.getSnapshot()).phase).toBe('stopped');
    expect(run.markStepDone.mock.calls.map(([request]) => request)).toEqual([
      {
        id: shower.id,
        stepId: shower.steps[0]?.id,
        timeSpentSeconds: 600,
        doneAt: '2026-12-16T12:10:00.000Z',
        run: {
          runId: '7b0f5d36-3c1f-4a2e-9d8b-5f6e1c2a3b4d',
          completionCount: 0,
          roundCount: 1,
          loopCount: 1,
          isLastOfStep: true,
          isLastOfTask: true,
        },
      },
    ]);
    expect(run.runLogApi.recordRunEnd.mock.calls.map(([record]) => record)).toEqual([
      {
        runId: '7b0f5d36-3c1f-4a2e-9d8b-5f6e1c2a3b4d',
        routineId: expect.any(String),
        routineName: 'Morning routine',
        endedAt: '2026-12-16T12:14:00.000Z',
        outcome: 'incomplete',
        stepRuns: [
          {
            taskId: shower.id,
            stepId: shower.steps[0]?.id,
            startedAt: '2026-12-16T12:00:00.000Z',
            estimateSeconds: 600,
            realSeconds: 600,
            outcome: 'done',
            pausedSeconds: 0,
            addedSeconds: 0,
            place: {
              position: 0,
              entryKey: `0:${shower.id}`,
              routines: [],
              groups: [],
              loopNumber: 1,
              loopCount: 1,
            },
          },
          {
            taskId: packGymBag.id,
            stepId: packGymBag.steps[0]?.id,
            startedAt: '2026-12-16T12:10:00.000Z',
            estimateSeconds: 300,
            realSeconds: 180,
            outcome: 'interrupted',
            pausedSeconds: 60,
            addedSeconds: 0,
            place: {
              position: 1,
              entryKey: `1:${packGymBag.id}`,
              routines: [],
              groups: [],
              loopNumber: 1,
              loopCount: 1,
            },
          },
        ],
        pauseChanges: [
          {
            type: 'paused',
            taskId: packGymBag.id,
            stepId: packGymBag.steps[0]?.id,
            occurredAt: '2026-12-16T12:13:00.000Z',
            lengthSeconds: null,
          },
        ],
        extensions: [],
      },
    ]);
    run.actor.stop();
  });

  it('stops a run that resumed by itself after a 1-minute pause, with 4 min of Shower interrupted', async () => {
    const shower = toTask('Shower', 10 * 60);
    const { actor, runLogApi } = startStoppableRun([shower]);
    await vi.advanceTimersByTimeAsync(3 * MINUTE);
    actor.send({ type: 'paused', lengthSeconds: 60 });
    await vi.advanceTimersByTimeAsync(2 * MINUTE);
    const phaseAtStop = toRoutineRunState(actor.getSnapshot()).phase;

    actor.send({ type: 'stopConfirmed' });
    await vi.advanceTimersByTimeAsync(10 * MINUTE);

    const record = runLogApi.recordRunEnd.mock.calls[0]?.[0];
    expect(phaseAtStop).toBe('running');
    expect(toRoutineRunState(actor.getSnapshot()).phase).toBe('stopped');
    expect(record?.outcome).toBe('incomplete');
    expect(record?.stepRuns.map(run => [run.realSeconds, run.outcome])).toEqual([
      [240, 'interrupted'],
    ]);
    expect(record?.pauseChanges.map(change => change.type)).toEqual(['paused', 'resumed']);
    actor.stop();
  });

  it('logs a 60 s Stretch stopped at 15 s as 15 s interrupted, then its full 60 s done in the next run', async () => {
    const stretch = toTask('Stretch', 60);
    const first = startStoppableRun([stretch]);
    await vi.advanceTimersByTimeAsync(15 * SECOND);
    first.actor.send({ type: 'paused' });
    first.actor.send({ type: 'stopConfirmed' });
    await vi.advanceTimersByTimeAsync(0);
    const second = startStoppableRun([stretch]);
    await vi.advanceTimersByTimeAsync(60 * SECOND);

    const stepRuns = [first, second].flatMap(run =>
      run.runLogApi.recordRunEnd.mock.calls.flatMap(([record]) => record.stepRuns)
    );

    expect(stepRuns.map(({ realSeconds, outcome }) => [realSeconds, outcome])).toEqual([
      [15, 'interrupted'],
      [60, 'done'],
    ]);
    expect(first.markStepDone).not.toHaveBeenCalled();
    expect(second.markStepDone.mock.calls[0]?.[0].timeSpentSeconds).toBe(60);
  });
});
