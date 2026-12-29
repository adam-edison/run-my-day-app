import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  RunListener,
  startAnnouncedRun,
  toTaskWithSteps,
} from '../_fixtures/announcement/announced-run';
import { toRoutine } from '../_fixtures/routine-editor/ready-routine-editor';
import { reopenKeptRun, startKeptRunOf, toRunStore } from '../_fixtures/routine-run/routine-run';

const SECOND = 1000;
const MINUTE = 60 * SECOND;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-16T07:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the announcements of a run that changes', () => {
  it('plans no start after a step with wait for done, and says the next step when you confirm done', async () => {
    const chores = toTaskWithSteps('Chores', [
      { title: 'Dishes', estimateSeconds: 60 },
      { title: 'Counters', estimateSeconds: 60, waitForDone: true },
      { title: 'Floor', estimateSeconds: 60 },
    ]);
    const { actor, listener } = await startAnnouncedRun(toRoutine('Cleaning', [chores]), {
      Cleaning: 1,
      'Dishes, 1 minute': 1,
      'Counters, 1 minute': 1,
      'Floor, 1 minute': 1,
    });

    const planned = listener.readPlanned();
    await vi.advanceTimersByTimeAsync(5 * MINUTE);
    actor.send({ type: 'doneConfirmed' });

    expect(planned).toEqual([
      '07:00:00 Cleaning',
      '07:00:01 Dishes, 1 minute',
      '07:01:00 Counters, 1 minute',
    ]);
    expect(listener.readPlayed()).toEqual([
      '07:00:00 Cleaning',
      '07:00:01 Dishes, 1 minute',
      '07:01:00 Counters, 1 minute',
      '07:05:00 Floor, 1 minute',
    ]);
    actor.stop();
  });

  it('moves the next start by the time that you add to the current step', async () => {
    const chores = toTaskWithSteps('Chores', [
      { title: 'Dishes', estimateSeconds: 60 },
      { title: 'Floor', estimateSeconds: 60 },
    ]);
    const { actor, listener } = await startAnnouncedRun(toRoutine('Cleaning', [chores]), {
      Cleaning: 1,
      'Dishes, 1 minute': 1,
      'Floor, 1 minute': 1,
      'Cleaning complete': 1,
    });

    await vi.advanceTimersByTimeAsync(30 * SECOND);
    actor.send({ type: 'extended', addedSeconds: 120 });

    expect(listener.readPlanned()).toEqual([
      '07:00:00 Cleaning',
      '07:00:01 Dishes, 1 minute',
      '07:03:00 Floor, 1 minute',
      '07:04:00 Cleaning complete',
    ]);
    actor.stop();
  });

  it('says "complete" at once when you skip the last step', async () => {
    const chores = toTaskWithSteps('Chores', [{ title: 'Dishes', estimateSeconds: 600 }]);
    const { actor, listener } = await startAnnouncedRun(toRoutine('Cleaning', [chores]), {
      Cleaning: 1,
      'Dishes, 10 minutes': 1,
      'Cleaning complete': 1,
    });

    await vi.advanceTimersByTimeAsync(MINUTE);
    actor.send({ type: 'stepSkipped' });

    expect(listener.readPlayed()).toEqual([
      '07:00:00 Cleaning',
      '07:00:01 Dishes, 10 minutes',
      '07:01:00 Cleaning complete',
    ]);
    actor.stop();
  });

  it('empties the queue when you stop the run, also while a sentence plays', async () => {
    const chores = toTaskWithSteps('Chores', [{ title: 'Dishes', estimateSeconds: 600 }]);
    const { actor, listener } = await startAnnouncedRun(toRoutine('Cleaning', [chores]), {
      Cleaning: 2,
      'Dishes, 10 minutes': 2,
      'Cleaning complete': 2,
    });

    await vi.advanceTimersByTimeAsync(SECOND);
    actor.send({ type: 'stopConfirmed' });

    expect(listener.readPlanned()).toEqual([]);
    actor.stop();
  });

  it('announces only what starts later when the app opens again during a step', async () => {
    const runStore = toRunStore();
    const chores = toTaskWithSteps('Chores', [
      { title: 'Dishes', estimateSeconds: 120 },
      { title: 'Floor', estimateSeconds: 60 },
    ]);
    const { actor } = startKeptRunOf(toRoutine('Cleaning', [chores]), runStore);
    await vi.advanceTimersByTimeAsync(MINUTE);
    actor.stop();

    await vi.advanceTimersByTimeAsync(10 * MINUTE);
    const { actor: reopened } = reopenKeptRun(runStore);
    const listener = new RunListener(reopened, {
      'Dishes, 2 minutes': 1,
      'Floor, 1 minute': 1,
      'Cleaning complete': 1,
    });
    await vi.advanceTimersByTimeAsync(0);

    expect(listener.readPlanned()).toEqual([
      '07:12:00 Floor, 1 minute',
      '07:13:00 Cleaning complete',
    ]);
    reopened.stop();
  });

  it('keeps the end of the routine off after the app opens again', async () => {
    const runStore = toRunStore();
    const chores = toTaskWithSteps('Chores', [
      { title: 'Dishes', estimateSeconds: 120 },
      { title: 'Floor', estimateSeconds: 60 },
    ]);
    const routine = { ...toRoutine('Cleaning', [chores]), announcesEnd: false };
    const { actor } = startKeptRunOf(routine, runStore);
    await vi.advanceTimersByTimeAsync(MINUTE);
    actor.stop();

    const { actor: reopened } = reopenKeptRun(runStore);
    const listener = new RunListener(reopened, { 'Floor, 1 minute': 1, 'Cleaning complete': 1 });
    await vi.advanceTimersByTimeAsync(0);

    expect(listener.readPlanned()).toEqual(['07:02:00 Floor, 1 minute']);
    reopened.stop();
  });
});
