import { sql } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { DeviceRunStoreClient } from '../../../src/device-data/api/device-run-store.client';
import {
  createDeviceDatabase,
  migrateDeviceDatabase,
  openDeviceDatabase,
} from '../../_fixtures/device-data/device-database';
import { toSavedRun } from '../../_fixtures/routine-run/saved-run';

const morningRunId = '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a';

const countItems = sql`select count(*) as count from routine_run_item`;

describe('the steps and the other lists of a run on SQLite', () => {
  it('writes only the step that changed when a run of 2,000 steps is saved again', async () => {
    const database = await openDeviceDatabase();
    const store = new DeviceRunStoreClient(database);
    const run = toSavedRun(morningRunId, 'Morning routine');
    const [step] = run.steps;
    const steps = Array.from({ length: 2000 }, (_, index) => ({
      ...step!,
      stepTitle: `Step ${index}`,
    }));
    const started = { ...run, steps };
    const changed = steps.with(1200, { ...step!, stepTitle: 'Stretch' });
    const next = { ...started, steps: changed, skippedIndexes: [3] };
    const written = sql`select count(*) as count from written`;

    store.saveRun(started, { changeId: 'first', now: 1 });
    database.run(sql`create table written (list text, position integer)`);
    database.run(sql`create trigger added after insert on routine_run_item
      begin insert into written values (new.list, new.position); end`);
    database.run(sql`create trigger changed after update on routine_run_item
      begin insert into written values (new.list, new.position); end`);
    store.saveRun(next, { changeId: 'second', now: 2 });

    expect(database.get(written)).toEqual({ count: 2 });
    expect(new DeviceRunStoreClient(database).readRuns().runs).toEqual([next]);
  });

  it('reads back shorter lists after the run is saved with fewer steps', async () => {
    const database = await openDeviceDatabase();
    const store = new DeviceRunStoreClient(database);
    const run = toSavedRun(morningRunId, 'Morning routine');
    const [step] = run.steps;
    const longer = { ...run, steps: [step!, step!, step!], skippedIndexes: [0, 1] };
    const shorter = { ...run, steps: [step!], skippedIndexes: [] };

    store.saveRun(longer, { changeId: 'first', now: 1 });
    store.saveRun(shorter, { changeId: 'second', now: 2 });

    expect(new DeviceRunStoreClient(database).readRuns().runs).toEqual([shorter]);
  });

  it('saves every step again when a removed run comes back', async () => {
    const database = await openDeviceDatabase();
    const store = new DeviceRunStoreClient(database);
    const run = toSavedRun(morningRunId, 'Morning routine');

    store.saveRun(run, { changeId: 'first', now: 1 });
    store.removeRun(morningRunId, { changeId: 'second', now: 2 });
    const left = database.get(countItems);
    store.saveRun(run, { changeId: 'third', now: 3 });

    expect(left).toEqual({ count: 0 });
    expect(new DeviceRunStoreClient(database).readRuns().runs).toEqual([run]);
  });

  it('keeps a run that is going while the app updates', async () => {
    const database = createDeviceDatabase();
    await migrateDeviceDatabase(database, 26);
    const run = {
      ...toSavedRun(morningRunId, 'Morning routine'),
      skippedIndexes: [0, 2],
      awayTaskIds: ['1d2e3f4a-5b6c-4d7e-8f9a-0b1c2d3e4f5a'],
      stoppedTaskIds: [],
    };
    const text = JSON.stringify(run);
    database.run(sql`insert into routine_run (id, run) values (${morningRunId}, ${text})`);

    await migrateDeviceDatabase(database);

    expect(new DeviceRunStoreClient(database).readRuns().runs).toEqual([run]);
  });
});
