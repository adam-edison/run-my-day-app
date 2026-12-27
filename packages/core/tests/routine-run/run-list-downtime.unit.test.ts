import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toRoutineRunState } from '../../src/routine-run/routine-run';
import { toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import { toRunStore } from '../_fixtures/routine-run/routine-run';
import { openRunList, readRunList } from '../_fixtures/routine-run/run-list';

const SECOND = 1000;
const MINUTE = 60 * SECOND;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-16T07:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('paused routines across app downtime', () => {
  it('shows Errands running with 14 min left, and Housework waiting, after 30 min of downtime', async () => {
    const runStore = toRunStore();
    const routines = {
      Housework: [toTask('Vacuum', 60 * 60)],
      Errands: [toTask('Buy stamps', 15 * 60)],
    };
    const { actor } = openRunList(routines, runStore);
    actor.send({ type: 'runRequested', routineId: 'Housework', runId: 'housework-run' });
    await vi.advanceTimersByTimeAsync(MINUTE);
    actor.send({ type: 'runRequested', routineId: 'Errands', runId: 'errands-run' });
    await vi.advanceTimersByTimeAsync(MINUTE);
    actor.send({ type: 'closed' });
    actor.stop();
    await vi.advanceTimersByTimeAsync(30 * MINUTE);

    const { actor: reopened } = openRunList(routines, runStore);
    await vi.advanceTimersByTimeAsync(0);
    const { currentEndsAt } = toRoutineRunState(reopened.getSnapshot());

    expect(readRunList(reopened)).toEqual({
      shown: 'Errands',
      phase: 'running',
      waiting: ['Housework'],
      message: null,
    });
    expect(currentEndsAt - Date.now()).toBe(14 * MINUTE);
    reopened.stop();
  });

  it('keeps the order in which the routines were paused', async () => {
    const runStore = toRunStore();
    const routines = {
      Housework: [toTask('Vacuum', 60 * 60)],
      Stretch: [toTask('Hamstrings', 20 * 60)],
      Errands: [toTask('Buy stamps', 15 * 60)],
    };
    const { actor } = openRunList(routines, runStore);
    actor.send({ type: 'runRequested', routineId: 'Stretch', runId: 'stretch-run' });
    await vi.advanceTimersByTimeAsync(MINUTE);
    actor.send({ type: 'runRequested', routineId: 'Housework', runId: 'housework-run' });
    await vi.advanceTimersByTimeAsync(MINUTE);
    actor.send({ type: 'runRequested', routineId: 'Errands', runId: 'errands-run' });
    await vi.advanceTimersByTimeAsync(MINUTE);
    actor.send({ type: 'runResumed', runId: 'stretch-run' });
    await vi.advanceTimersByTimeAsync(MINUTE);
    actor.stop();

    const { actor: reopened } = openRunList(routines, runStore);
    await vi.advanceTimersByTimeAsync(0);

    expect(readRunList(reopened)).toMatchObject({
      shown: 'Stretch',
      waiting: ['Housework', 'Errands'],
    });
    reopened.stop();
  });

  it('keeps Housework waiting when Errands is started before the saved routines are read', async () => {
    const runStore = toRunStore();
    const routines = {
      Housework: [toTask('Vacuum', 60 * 60)],
      Errands: [toTask('Buy stamps', 15 * 60)],
    };
    const { actor } = openRunList(routines, runStore);
    actor.send({ type: 'runRequested', routineId: 'Housework', runId: 'housework-run' });
    await vi.advanceTimersByTimeAsync(MINUTE);
    actor.send({ type: 'paused' });
    actor.stop();

    const { actor: reopened } = openRunList(routines, runStore);
    reopened.send({ type: 'runRequested', routineId: 'Errands', runId: 'errands-run' });
    reopened.send({ type: 'runOpened', routineId: 'Errands', runId: 'opened-run' });
    await vi.advanceTimersByTimeAsync(0);

    expect(readRunList(reopened)).toEqual({
      shown: 'Errands',
      phase: 'running',
      waiting: ['Housework'],
      message: null,
    });
    reopened.stop();
  });
});
