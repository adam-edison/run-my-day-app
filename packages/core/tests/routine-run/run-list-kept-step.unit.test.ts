import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toRoutineRunState } from '../../src/routine-run/routine-run';
import { toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import { waitingForDone } from '../_fixtures/routine-run/routine-run';
import { openRunList, readRunList } from '../_fixtures/routine-run/run-list';

const SECOND = 1000;
const MINUTE = 60 * SECOND;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-16T07:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the current step of a routine that waits behind another one', () => {
  it('continues at 2 min of overtime after 10 min behind Errands', async () => {
    const { actor } = openRunList({
      Housework: [waitingForDone(toTask('Vacuum', 5 * 60))],
      Errands: [toTask('Buy stamps', 15 * 60)],
    });
    actor.send({ type: 'runRequested', routineId: 'Housework', runId: 'housework-run' });
    await vi.advanceTimersByTimeAsync(7 * MINUTE);

    actor.send({ type: 'runRequested', routineId: 'Errands', runId: 'errands-run' });
    await vi.advanceTimersByTimeAsync(10 * MINUTE);
    actor.send({ type: 'runResumed', runId: 'housework-run' });
    await vi.advanceTimersByTimeAsync(0);
    const state = toRoutineRunState(actor.getSnapshot());

    expect(state.phase).toBe('running');
    expect(state.isOvertime).toBe(true);
    expect(Date.now() - state.currentEndsAt).toBe(2 * MINUTE);
    actor.stop();
  });

  it('keeps the added minute of Mop and the skipped Vacuum', async () => {
    const { actor } = openRunList({
      Housework: [toTask('Vacuum', 5 * 60), toTask('Mop', 5 * 60)],
      Errands: [toTask('Buy stamps', 15 * 60)],
    });
    actor.send({ type: 'runRequested', routineId: 'Housework', runId: 'housework-run' });
    await vi.advanceTimersByTimeAsync(0);
    actor.send({ type: 'stepSkipped' });
    actor.send({ type: 'extended', addedSeconds: 60 });

    actor.send({ type: 'runRequested', routineId: 'Errands', runId: 'errands-run' });
    await vi.advanceTimersByTimeAsync(10 * MINUTE);
    actor.send({ type: 'runResumed', runId: 'housework-run' });
    const state = toRoutineRunState(actor.getSnapshot());

    expect(state.steps[state.currentIndex]?.taskTitle).toBe('Mop');
    expect(state.skippedIndexes).toEqual([0]);
    expect(state.currentEndsAt - Date.now()).toBe(6 * MINUTE);
    actor.stop();
  });

  it('records each pause and resume of Housework in its run, with the real time of its step', async () => {
    const { actor, runLogApi } = openRunList({
      Housework: [toTask('Vacuum', 60 * 60)],
      Errands: [toTask('Buy stamps', 15 * 60)],
    });
    actor.send({ type: 'runRequested', routineId: 'Housework', runId: 'housework-run' });
    await vi.advanceTimersByTimeAsync(4 * MINUTE);
    actor.send({ type: 'runRequested', routineId: 'Errands', runId: 'errands-run' });
    await vi.advanceTimersByTimeAsync(10 * MINUTE);
    actor.send({ type: 'runResumed', runId: 'housework-run' });
    await vi.advanceTimersByTimeAsync(2 * MINUTE);

    actor.send({ type: 'doneConfirmed' });
    await vi.advanceTimersByTimeAsync(0);

    const [record] = runLogApi.recordRunEnd.mock.calls[0] ?? [];
    expect(record).toMatchObject({
      runId: 'housework-run',
      outcome: 'complete',
      stepRuns: [{ realSeconds: 6 * 60, outcome: 'done' }],
      pauseChanges: [
        { type: 'paused', occurredAt: '2026-12-16T07:04:00.000Z' },
        { type: 'resumed', occurredAt: '2026-12-16T07:14:00.000Z' },
      ],
    });
    actor.stop();
  });

  it('names the step of Housework that was refused while Errands runs', async () => {
    const vacuum = toTask('Vacuum', 60 * 60);
    const { actor } = openRunList({
      Housework: [vacuum],
      Errands: [toTask('Buy stamps', 15 * 60)],
    });
    actor.send({ type: 'runRequested', routineId: 'Housework', runId: 'housework-run' });
    await vi.advanceTimersByTimeAsync(MINUTE);
    actor.send({ type: 'runRequested', routineId: 'Errands', runId: 'errands-run' });
    await vi.advanceTimersByTimeAsync(0);

    const stepId = vacuum.steps[0]?.id ?? '';
    actor.send({ type: 'stepRefused', stepId, rejection: 'notFound' });
    const { notes } = toRoutineRunState(actor.getSnapshot());
    actor.send({ type: 'noteClosed' });

    expect(notes).toHaveLength(1);
    expect(notes[0]?.reason).toBe('deleted');
    expect(readRunList(actor).shown).toBe('Errands');
    expect(toRoutineRunState(actor.getSnapshot()).notes).toEqual([]);
    actor.stop();
  });
});
