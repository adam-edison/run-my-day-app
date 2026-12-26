import { describe, expect, it } from 'vitest';

import { openDeviceRun, toSavedRun } from '../../_fixtures/device-data/device-run';

const morningRunId = '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a';
const eveningRunId = '1d2e3f4a-5b6c-4d7e-8f9a-0b1c2d3e4f5a';
const routineId = '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d';

describe('device run on SQLite', () => {
  it('reads back the run it saved', async () => {
    const { runs } = await openDeviceRun();
    const run = toSavedRun(morningRunId, 'Morning routine');

    await runs.saveRun(run);

    expect(await runs.readRuns()).toEqual([run]);
  });

  it('keeps only the newest saved run', async () => {
    const { runs } = await openDeviceRun();
    await runs.saveRun(toSavedRun(morningRunId, 'Morning routine'));

    await runs.saveRun(toSavedRun(eveningRunId, 'Evening routine'));
    const kept = await runs.readRuns();

    expect(kept.map(run => run.routineName)).toEqual(['Evening routine']);
  });

  it('reads no run after the run is removed', async () => {
    const { runs } = await openDeviceRun();
    await runs.saveRun(toSavedRun(morningRunId, 'Morning routine'));

    await runs.removeRun(morningRunId);

    expect(await runs.readRuns()).toEqual([]);
  });

  it('queues the run start and the run end in the outbox, in that order', async () => {
    const { runs, outbox, queueChange } = await openDeviceRun();
    const startedAt = '2026-12-16T07:00:00.000Z';
    const endedAt = '2026-12-16T07:05:00.000Z';
    const routineName = 'Morning routine';

    await runs.recordRunStart({ runId: morningRunId, routineId, routineName, startedAt });
    await runs.recordRunEnd({
      runId: morningRunId,
      routineId,
      routineName,
      endedAt,
      outcome: 'complete',
      stepRuns: [],
      pauseChanges: [],
      extensions: [],
    });

    const changes = outbox.readQueuedEntries().map(entry => entry.change);

    expect(changes.map(change => change.type)).toEqual(['recordRunStart', 'recordRunEnd']);
    expect(changes[0]?.request).toEqual({ runId: morningRunId, routineId, routineName, startedAt });
    expect(queueChange).toHaveBeenCalledTimes(2);
  });
});
