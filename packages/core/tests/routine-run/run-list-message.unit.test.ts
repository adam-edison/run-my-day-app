import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import { openRunList, readRunList } from '../_fixtures/routine-run/run-list';

const MINUTE = 60 * 1000;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-16T07:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the message that Housework is waiting', () => {
  it('goes away when Housework is stopped without resuming it', async () => {
    const { actor } = openRunList({
      Housework: [toTask('Vacuum', 60 * 60)],
      Errands: [toTask('Buy stamps', 15 * 60)],
    });
    actor.send({ type: 'runRequested', routineId: 'Housework', runId: 'housework-run' });
    await vi.advanceTimersByTimeAsync(MINUTE);
    actor.send({ type: 'runRequested', routineId: 'Errands', runId: 'errands-run' });
    await vi.advanceTimersByTimeAsync(0);
    actor.send({ type: 'doneConfirmed' });
    const waiting = readRunList(actor);

    actor.send({ type: 'stopConfirmed' });

    expect(waiting.message).toMatchObject({ type: 'runEnded', waitingName: 'Housework' });
    expect(readRunList(actor)).toEqual({
      shown: 'Housework',
      phase: 'stopped',
      waiting: [],
      message: null,
    });
    actor.stop();
  });

  it('goes away when the last step of the paused Housework is confirmed done', async () => {
    const { actor } = openRunList({
      Housework: [toTask('Vacuum', 60 * 60)],
      Errands: [toTask('Buy stamps', 15 * 60)],
    });
    actor.send({ type: 'runRequested', routineId: 'Housework', runId: 'housework-run' });
    await vi.advanceTimersByTimeAsync(MINUTE);
    actor.send({ type: 'runRequested', routineId: 'Errands', runId: 'errands-run' });
    await vi.advanceTimersByTimeAsync(0);
    actor.send({ type: 'stopConfirmed' });

    actor.send({ type: 'doneConfirmed' });

    expect(readRunList(actor)).toMatchObject({
      shown: 'Housework',
      phase: 'complete',
      message: null,
    });
    actor.stop();
  });
});

describe('resuming a routine while another one is still loading', () => {
  it('keeps Housework running, and does not start Stretch', async () => {
    const { actor } = openRunList({
      Housework: [toTask('Vacuum', 60 * 60)],
      Errands: [toTask('Buy stamps', 15 * 60)],
      Stretch: [toTask('Hamstrings', 10 * 60)],
    });
    actor.send({ type: 'runRequested', routineId: 'Housework', runId: 'housework-run' });
    await vi.advanceTimersByTimeAsync(MINUTE);
    actor.send({ type: 'runRequested', routineId: 'Errands', runId: 'errands-run' });
    await vi.advanceTimersByTimeAsync(MINUTE);

    actor.send({ type: 'runRequested', routineId: 'Stretch', runId: 'stretch-run' });
    actor.send({ type: 'runResumed', runId: 'housework-run' });
    await vi.advanceTimersByTimeAsync(MINUTE);

    expect(readRunList(actor)).toEqual({
      shown: 'Housework',
      phase: 'running',
      waiting: ['Errands'],
      message: null,
    });
    actor.stop();
  });
});
