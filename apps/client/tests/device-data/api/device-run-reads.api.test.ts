import { describe, expect, it } from 'vitest';

import { openDeviceRun, toBackgroundTask } from '../../_fixtures/device-data/device-run';
import { toSavedRun } from '../../_fixtures/routine-run/saved-run';

const eventMemory = { blocks: [], toldEventIds: [] };

const morningRunId = '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a';

describe('reads of the runs on SQLite', () => {
  it('reads a step in the background that is still being saved', async () => {
    const { promise: saved, resolve: finishSaves } = Promise.withResolvers<void>();
    const { runs } = await openDeviceRun(undefined, saved);
    const run = toSavedRun(morningRunId, 'Housework');
    const washing = toBackgroundTask('washing', 'Wash');

    await runs.saveRun(run);
    const reading = runs.readRuns();
    await runs.saveBackgroundTasks([washing]);
    finishSaves();

    expect(await reading).toEqual({
      runs: [run],
      background: [washing],
      eventMemory,
      elsewhere: null,
    });
  });
});
