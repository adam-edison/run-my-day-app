import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toRoutineRunState, toRunWithSource } from '../../src/routine-run/routine-run';
import { toRunStore } from '../_fixtures/routine-run/routine-run';
import { openRunsByHand, toStepSource, toTaskOf } from '../_fixtures/routine-run/run-by-hand';
import { readRunList } from '../_fixtures/routine-run/run-list';

const eventMemory = { blocks: [], toldEventIds: [] };

const MINUTE = 60 * 1000;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-28T19:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('a run by hand beside other runs', () => {
  it('pauses Morning routine at 14:04, and continues Shower with 6 min left at 14:06', async () => {
    const task = toTaskOf('Errands', [{ title: 'Buy stamps', estimateSeconds: 20 * 60 }]);
    const { actor, start } = openRunsByHand(task);
    start({ type: 'routine', id: 'Morning routine' });
    await vi.advanceTimersByTimeAsync(4 * MINUTE);

    start(toStepSource(task, 'Buy stamps'));
    await vi.advanceTimersByTimeAsync(2 * MINUTE);
    const during = readRunList(actor);
    start({ type: 'routine', id: 'Morning routine' });
    const after = readRunList(actor);
    const { currentEndsAt } = toRoutineRunState(actor.getSnapshot());

    expect(during).toMatchObject({ shown: 'Buy stamps', waiting: ['Morning routine'] });
    expect(after).toMatchObject({ shown: 'Morning routine', waiting: ['Buy stamps'] });
    expect(currentEndsAt - Date.now()).toBe(6 * MINUTE);
    actor.stop();
  });

  it('shows Stretch, still paused, when Buy stamps ends after Housework and Stretch were paused', async () => {
    const task = toTaskOf('Errands', [{ title: 'Buy stamps', estimateSeconds: 60 }]);
    const { actor, start } = openRunsByHand(task);
    start({ type: 'routine', id: 'Housework' });
    await vi.advanceTimersByTimeAsync(MINUTE);
    start({ type: 'routine', id: 'Stretch' });
    await vi.advanceTimersByTimeAsync(MINUTE);

    start(toStepSource(task, 'Buy stamps'));
    await vi.advanceTimersByTimeAsync(MINUTE);

    expect(readRunList(actor)).toEqual({
      shown: 'Stretch',
      phase: 'paused',
      waiting: ['Housework'],
      message: {
        type: 'runEnded',
        name: 'Buy stamps',
        outcome: 'complete',
        waitingName: 'Stretch',
      },
    });
    actor.stop();
  });

  it('resumes the paused run of Buy stamps when you start it again', async () => {
    const task = toTaskOf('Errands', [{ title: 'Buy stamps', estimateSeconds: 20 * 60 }]);
    const { actor, start } = openRunsByHand(task);
    start(toStepSource(task, 'Buy stamps'));
    await vi.advanceTimersByTimeAsync(5 * MINUTE);
    actor.send({ type: 'paused' });
    await vi.advanceTimersByTimeAsync(3 * MINUTE);

    start(toStepSource(task, 'Buy stamps'));
    const { currentEndsAt } = toRoutineRunState(actor.getSnapshot());

    expect(readRunList(actor)).toMatchObject({ phase: 'running', waiting: [] });
    expect(currentEndsAt - Date.now()).toBe(15 * MINUTE);
    actor.stop();
  });

  it('gives Buy stamps a run of its own while the run of its task is paused', async () => {
    const task = toTaskOf('Errands', [{ title: 'Buy stamps', estimateSeconds: 20 * 60 }]);
    const { actor, start } = openRunsByHand(task);
    start({ type: 'task', id: task.id });
    await vi.advanceTimersByTimeAsync(5 * MINUTE);

    start(toStepSource(task, 'Buy stamps'));
    await vi.advanceTimersByTimeAsync(0);

    expect(readRunList(actor)).toMatchObject({ shown: 'Buy stamps', waiting: ['Errands'] });
    actor.stop();
  });

  it('says that Buy stamps ended, and not that it is complete, when you skip it while Morning routine waits', async () => {
    const task = toTaskOf('Errands', [{ title: 'Buy stamps', estimateSeconds: 20 * 60 }]);
    const { actor, start } = openRunsByHand(task);
    start({ type: 'routine', id: 'Morning routine' });
    await vi.advanceTimersByTimeAsync(MINUTE);
    start(toStepSource(task, 'Buy stamps'));
    await vi.advanceTimersByTimeAsync(MINUTE);

    actor.send({ type: 'stepSkipped' });
    await vi.advanceTimersByTimeAsync(0);

    expect(readRunList(actor)).toEqual({
      shown: 'Morning routine',
      phase: 'paused',
      waiting: [],
      message: {
        type: 'runEnded',
        name: 'Buy stamps',
        outcome: 'ended',
        waitingName: 'Morning routine',
      },
    });
    actor.stop();
  });

  it.each(['step', 'task'] as const)(
    'starts nothing when the run page of a %s opens without a run',
    async type => {
      const task = toTaskOf('Errands', [{ title: 'Buy stamps' }]);
      const source = type === 'step' ? toStepSource(task, 'Buy stamps') : { type, id: task.id };
      const { actor, runLogApi } = openRunsByHand(task);

      actor.send({ type: 'runOpened', source, runId: '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a' });
      await vi.advanceTimersByTimeAsync(MINUTE);

      expect(toRoutineRunState(actor.getSnapshot()).phase).toBe('idle');
      expect(runLogApi.recordRunStart).not.toHaveBeenCalled();
      actor.stop();
    }
  );

  it('keeps Morning routine running when Buy stamps is already done', async () => {
    const task = toTaskOf('Errands', [
      { title: 'Buy stamps', status: 'done' },
      { title: 'Mail the letter' },
    ]);
    const { actor, start } = openRunsByHand(task);
    start({ type: 'routine', id: 'Morning routine' });
    await vi.advanceTimersByTimeAsync(MINUTE);

    start(toStepSource(task, 'Buy stamps'));
    await vi.advanceTimersByTimeAsync(0);

    expect(readRunList(actor)).toEqual({
      shown: 'Morning routine',
      phase: 'running',
      waiting: [],
      message: { type: 'nothingPlays', sourceType: 'step', name: 'Buy stamps' },
    });
    actor.stop();
  });
});

describe('a run by hand after the app closes', () => {
  it.each(['step', 'task'] as const)(
    'continues the run of a %s with the 5 min that it had played',
    async type => {
      const task = toTaskOf('Errands', [{ title: 'Buy stamps', estimateSeconds: 20 * 60 }]);
      const runStore = toRunStore();
      const source = type === 'step' ? toStepSource(task, 'Buy stamps') : { type, id: task.id };
      const { actor, start } = openRunsByHand(task, runStore);
      start(source);
      await vi.advanceTimersByTimeAsync(5 * MINUTE);
      actor.send({ type: 'pageHidden' });
      actor.stop();
      await vi.advanceTimersByTimeAsync(10 * MINUTE);

      const { actor: reopened } = openRunsByHand(task, runStore);
      await vi.advanceTimersByTimeAsync(0);
      const state = toRoutineRunState(reopened.getSnapshot());

      expect(state.source).toEqual(source);
      expect(state.currentEndsAt - Date.now()).toBe(15 * MINUTE);
      reopened.stop();
    }
  );

  it('continues a run that the app saved when only a routine could run', async () => {
    const task = toTaskOf('Errands', [{ title: 'Buy stamps' }]);
    const runStore = toRunStore();
    const { actor, start } = openRunsByHand(task, runStore);
    start({ type: 'routine', id: 'morning' });
    await vi.advanceTimersByTimeAsync(4 * MINUTE);
    actor.send({ type: 'pageHidden' });
    actor.stop();
    const savedRuns = runStore.saveRun.mock.calls.map(([run]) => run);
    const olderRuns = savedRuns
      .slice(-1)
      .map(({ source, name, ...contents }) =>
        toRunWithSource({ ...contents, routineId: source.id, routineName: name })
      );
    const deviceRuns = { runs: olderRuns, background: [], eventMemory, elsewhere: null };

    const { actor: reopened } = openRunsByHand(task, {
      ...toRunStore(),
      readRuns: () => Promise.resolve(deviceRuns),
      readNewestRuns: () => Promise.resolve(deviceRuns),
    });
    await vi.advanceTimersByTimeAsync(0);
    const state = toRoutineRunState(reopened.getSnapshot());

    expect(state.source).toEqual({ type: 'routine', id: 'morning' });
    expect(state.currentEndsAt - Date.now()).toBe(6 * MINUTE);
    reopened.stop();
  });
});
