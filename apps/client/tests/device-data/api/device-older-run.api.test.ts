import { describe, expect, it } from 'vitest';

import { DeviceRunStoreClient } from '../../../src/device-data/api/device-run-store.client';
import { deviceBackgroundTasks, deviceRun } from '../../../src/device-data/device-data.schema';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import { toBackgroundTask } from '../../_fixtures/device-data/device-run';
import { toSavedRun } from '../../_fixtures/routine-run/saved-run';

const morningRunId = '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a';

describe('runs of an older app version on SQLite', () => {
  it('reads the one group of each step that an older app version saved as a list of groups', async () => {
    const database = await openDeviceDatabase();
    const run = toSavedRun(morningRunId, 'Morning routine');
    const wash = toBackgroundTask('laundry', 'Wash');
    const round = {
      id: 'round',
      name: 'Round',
      roundNumber: 2,
      roundCount: 8,
      estimateSeconds: 40,
    };
    const olderSteps = run.steps.map(({ groups: _groups, ...step }) => ({ ...step, group: round }));
    const olderRun = { ...run, steps: olderSteps };
    const olderWash = { ...wash, steps: olderSteps };
    database.insert(deviceRun).values({ id: run.runId, run: olderRun }).run();
    database
      .insert(deviceBackgroundTasks)
      .values({ id: 1, tasks: [olderWash] })
      .run();

    const { runs, background } = new DeviceRunStoreClient(database).readRuns();

    expect(runs).toEqual([
      { ...run, steps: run.steps.map(step => ({ ...step, groups: [round] })) },
    ]);
    expect(background).toEqual([
      { ...wash, steps: run.steps.map(step => ({ ...step, groups: [round] })) },
    ]);
  });
});
