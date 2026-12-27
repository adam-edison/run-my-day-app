import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toRoutineRunState } from '../../src/routine-run/routine-run';
import { toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import { openRunList, readRunList } from '../_fixtures/routine-run/run-list';

const SECOND = 1000;
const MINUTE = 60 * SECOND;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-16T07:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('starting a routine while another one runs', () => {
  it('pauses Morning routine at 07:04 when Errands starts, and continues Shower with 6 min left at 07:06', async () => {
    const { actor } = openRunList({
      'Morning routine': [toTask('Shower', 10 * 60)],
      Errands: [toTask('Buy stamps', 15 * 60)],
    });
    actor.send({ type: 'runRequested', routineId: 'Morning routine', runId: 'morning-run' });
    await vi.advanceTimersByTimeAsync(4 * MINUTE);

    actor.send({ type: 'runRequested', routineId: 'Errands', runId: 'errands-run' });
    await vi.advanceTimersByTimeAsync(2 * MINUTE);
    const during = readRunList(actor);
    actor.send({ type: 'runResumed', runId: 'morning-run' });
    const after = readRunList(actor);
    const { currentEndsAt } = toRoutineRunState(actor.getSnapshot());

    expect(during).toEqual({
      shown: 'Errands',
      phase: 'running',
      waiting: ['Morning routine'],
      message: null,
    });
    expect(after).toEqual({
      shown: 'Morning routine',
      phase: 'running',
      waiting: ['Errands'],
      message: null,
    });
    expect(currentEndsAt - Date.now()).toBe(6 * MINUTE);
    actor.stop();
  });

  it('brings back Stretch and then Housework, each still paused, until you resume it', async () => {
    const { actor } = openRunList({
      Housework: [toTask('Vacuum', 60 * 60)],
      Stretch: [toTask('Hamstrings', 14 * 60)],
      Errands: [toTask('Buy stamps', 15 * 60)],
    });
    actor.send({ type: 'runRequested', routineId: 'Housework', runId: 'housework-run' });
    await vi.advanceTimersByTimeAsync(20 * MINUTE);
    actor.send({ type: 'runRequested', routineId: 'Stretch', runId: 'stretch-run' });
    await vi.advanceTimersByTimeAsync(5 * MINUTE);
    actor.send({ type: 'runRequested', routineId: 'Errands', runId: 'errands-run' });
    await vi.advanceTimersByTimeAsync(0);
    const allThree = readRunList(actor);

    await vi.advanceTimersByTimeAsync(16 * MINUTE);
    const afterErrands = readRunList(actor);
    actor.send({ type: 'resumed' });
    const resumed = readRunList(actor);
    await vi.advanceTimersByTimeAsync(9 * MINUTE);
    const afterStretch = readRunList(actor);
    await vi.advanceTimersByTimeAsync(2 * MINUTE);
    actor.send({ type: 'resumed' });
    const { currentEndsAt } = toRoutineRunState(actor.getSnapshot());

    expect(allThree.waiting).toEqual(['Housework', 'Stretch']);
    expect(afterErrands).toEqual({
      shown: 'Stretch',
      phase: 'paused',
      waiting: ['Housework'],
      message: {
        type: 'runEnded',
        routineName: 'Errands',
        outcome: 'complete',
        waitingName: 'Stretch',
      },
    });
    expect(resumed).toMatchObject({ shown: 'Stretch', phase: 'running', message: null });
    expect(afterStretch).toEqual({
      shown: 'Housework',
      phase: 'paused',
      waiting: [],
      message: {
        type: 'runEnded',
        routineName: 'Stretch',
        outcome: 'complete',
        waitingName: 'Housework',
      },
    });
    expect(readRunList(actor)).toMatchObject({ shown: 'Housework', phase: 'running' });
    expect(currentEndsAt - Date.now()).toBe(40 * MINUTE);
    actor.stop();
  });

  it('says that Errands stopped, and shows Housework paused, after you stop Errands', async () => {
    const { actor } = openRunList({
      Housework: [toTask('Vacuum', 60 * 60)],
      Errands: [toTask('Buy stamps', 15 * 60)],
    });
    actor.send({ type: 'runRequested', routineId: 'Housework', runId: 'housework-run' });
    await vi.advanceTimersByTimeAsync(MINUTE);
    actor.send({ type: 'runRequested', routineId: 'Errands', runId: 'errands-run' });
    await vi.advanceTimersByTimeAsync(MINUTE);

    actor.send({ type: 'stopConfirmed' });

    expect(readRunList(actor)).toEqual({
      shown: 'Housework',
      phase: 'paused',
      waiting: [],
      message: {
        type: 'runEnded',
        routineName: 'Errands',
        outcome: 'stopped',
        waitingName: 'Housework',
      },
    });
    actor.stop();
  });

  it('keeps Housework waiting past the 10 min of its own pause once Errands starts', async () => {
    const { actor } = openRunList({
      Housework: [toTask('Vacuum', 60 * 60)],
      Errands: [toTask('Buy stamps', 15 * 60)],
    });
    actor.send({ type: 'runRequested', routineId: 'Housework', runId: 'housework-run' });
    await vi.advanceTimersByTimeAsync(MINUTE);
    actor.send({ type: 'paused', lengthSeconds: 600 });
    actor.send({ type: 'runRequested', routineId: 'Errands', runId: 'errands-run' });
    await vi.advanceTimersByTimeAsync(12 * MINUTE);
    const during = readRunList(actor);

    actor.send({ type: 'stopConfirmed' });
    const { pauseSeconds } = toRoutineRunState(actor.getSnapshot());

    expect(during).toMatchObject({ shown: 'Errands', phase: 'running', waiting: ['Housework'] });
    expect(readRunList(actor)).toMatchObject({ shown: 'Housework', phase: 'paused' });
    expect(pauseSeconds).toBeNull();
    actor.stop();
  });

  it('resumes the paused Housework instead of starting it a second time', async () => {
    const { actor, runLogApi } = openRunList({
      Housework: [toTask('Vacuum', 60 * 60)],
      Errands: [toTask('Buy stamps', 15 * 60)],
    });
    actor.send({ type: 'runRequested', routineId: 'Housework', runId: 'housework-run' });
    await vi.advanceTimersByTimeAsync(MINUTE);
    actor.send({ type: 'runRequested', routineId: 'Errands', runId: 'errands-run' });
    await vi.advanceTimersByTimeAsync(MINUTE);

    actor.send({ type: 'runRequested', routineId: 'Housework', runId: 'another-run' });
    await vi.advanceTimersByTimeAsync(0);

    expect(readRunList(actor)).toMatchObject({
      shown: 'Housework',
      phase: 'running',
      waiting: ['Errands'],
    });
    expect(runLogApi.recordRunStart).toHaveBeenCalledTimes(2);
    actor.stop();
  });

  it('is complete only after the last routine ends', async () => {
    const { actor } = openRunList({
      Housework: [toTask('Vacuum', 60 * 60)],
      Errands: [toTask('Buy stamps', 15 * 60)],
    });
    actor.send({ type: 'runRequested', routineId: 'Housework', runId: 'housework-run' });
    await vi.advanceTimersByTimeAsync(MINUTE);
    actor.send({ type: 'runRequested', routineId: 'Errands', runId: 'errands-run' });
    await vi.advanceTimersByTimeAsync(0);

    actor.send({ type: 'doneConfirmed' });
    const afterErrands = readRunList(actor);
    actor.send({ type: 'resumed' });
    actor.send({ type: 'doneConfirmed' });

    expect(afterErrands).toMatchObject({ shown: 'Housework', phase: 'paused' });
    expect(readRunList(actor)).toEqual({
      shown: 'Housework',
      phase: 'complete',
      waiting: [],
      message: null,
    });
    actor.stop();
  });
});
