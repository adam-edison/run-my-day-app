import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toRoutine, toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import { toRunLines } from '../_fixtures/routine-run/logged-run';
import { reopenKeptRun, startKeptRunOf, toRunStore } from '../_fixtures/routine-run/routine-run';

const MINUTE = 60 * 1000;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-16T08:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the run of a routine inside a routine, across a reload', () => {
  it('records the start of Cleaning routine once, and its end after the reload under the same run', async () => {
    const runStore = toRunStore();
    const morning = toRoutine('Morning routine', [
      toTask('Make bed', 5 * 60),
      toRoutine('Cleaning routine', [toTask('Wipe counter', 5 * 60)]),
    ]);
    const { actor, runLogApi } = startKeptRunOf(morning, runStore);
    await vi.advanceTimersByTimeAsync(6 * MINUTE);
    actor.send({ type: 'pageHidden' });
    actor.stop();

    const { actor: reopened, runLogApi: reopenedLog } = reopenKeptRun(runStore);
    await vi.advanceTimersByTimeAsync(4 * MINUTE);

    expect(toRunLines(runLogApi)).toEqual([
      '08:00 Morning routine started',
      '08:05 Cleaning routine started',
    ]);
    expect(toRunLines(reopenedLog)).toEqual([
      '08:10 Cleaning routine complete',
      '08:10 Morning routine complete',
    ]);
    expect(reopenedLog.recordRunEnd.mock.calls[0]?.[0].runId).toBe(
      runLogApi.recordRunStart.mock.calls[1]?.[0].runId
    );
    reopened.stop();
  });
});
