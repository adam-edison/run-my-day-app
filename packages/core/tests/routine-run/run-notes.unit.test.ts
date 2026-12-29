import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { type RoutineRunApis, toRoutineRunState } from '../../src/routine-run/routine-run';
import { toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import { startRun } from '../_fixtures/routine-run/routine-run';
import { toRunRequest } from '../_fixtures/routine-run/run-list';

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-16T12:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the notes about steps that were not saved', () => {
  it('closes the oldest note first, and keeps the other one, also after the run is complete', async () => {
    const makeBed = toTask('Make bed', 60);
    const shower = toTask('Shower', 60);
    const markStepDone = vi
      .fn<RoutineRunApis['taskApi']['markStepDone']>()
      .mockResolvedValueOnce({ type: 'rejected', rejection: 'notFound' })
      .mockResolvedValue({ type: 'rejected', rejection: 'taskLocked' });
    const actor = startRun([makeBed, shower], markStepDone);
    await vi.advanceTimersByTimeAsync(0);
    actor.send({ type: 'doneConfirmed' });
    await vi.advanceTimersByTimeAsync(0);
    actor.send({ type: 'doneConfirmed' });
    await vi.advanceTimersByTimeAsync(0);

    actor.send({ type: 'noteClosed' });
    const afterOne = toRoutineRunState(actor.getSnapshot());
    actor.send({ type: 'noteClosed' });

    expect(afterOne.phase).toBe('complete');
    expect(afterOne.notes).toEqual([{ stepTitle: 'Do it', reason: 'taskEnded' }]);
    expect(toRoutineRunState(actor.getSnapshot()).notes).toEqual([]);
    actor.stop();
  });

  it('drops a note of an ended run when another run is requested', async () => {
    const markStepDone = vi
      .fn<RoutineRunApis['taskApi']['markStepDone']>()
      .mockResolvedValue({ type: 'rejected', rejection: 'notFound' });
    const actor = startRun([toTask('Shower', 60)], markStepDone);
    await vi.advanceTimersByTimeAsync(0);
    actor.send({ type: 'doneConfirmed' });
    await vi.advanceTimersByTimeAsync(0);
    const notesAtTheEnd = toRoutineRunState(actor.getSnapshot()).notes;

    actor.send(toRunRequest('evening', 'second-run'));

    expect(notesAtTheEnd).toEqual([{ stepTitle: 'Do it', reason: 'deleted' }]);
    expect(toRoutineRunState(actor.getSnapshot()).notes).toEqual([]);
    actor.stop();
  });
});
