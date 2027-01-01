import { describe, expect, it } from 'vitest';

import { toDeviceTask, toSaveEntry } from '../../_fixtures/device-data/device-entries';
import { toDeviceStep } from '../../_fixtures/device-data/device-routine';
import { openDeviceRun, toBackgroundTask } from '../../_fixtures/device-data/device-run';
import { toSavedRun } from '../../_fixtures/routine-run/saved-run';

const eventMemory = { blocks: [], toldEventIds: [] };

const morningRunId = '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a';
const eveningRunId = '1d2e3f4a-5b6c-4d7e-8f9a-0b1c2d3e4f5a';
const routineId = '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d';

describe('device run on SQLite', () => {
  it('reads back the run it saved', async () => {
    const { runs } = await openDeviceRun();
    const run = toSavedRun(morningRunId, 'Morning routine');

    await runs.saveRun(run);

    expect(await runs.readRuns()).toEqual({
      runs: [run],
      background: [],
      eventMemory,
      elsewhere: null,
    });
  });

  it('saves a run only after the screen shows it', async () => {
    const { promise: painted, resolve: showScreen } = Promise.withResolvers<void>();
    const { runs, runStore } = await openDeviceRun(painted);

    const saving = runs.saveRun(toSavedRun(morningRunId, 'Morning routine'));
    await new Promise(resolve => setTimeout(resolve, 0));
    const savedBefore = runStore.readRuns().runs.map(run => run.name);
    showScreen();
    await saving;

    expect(savedBefore).toEqual([]);
    expect(runStore.readRuns().runs.map(run => run.name)).toEqual(['Morning routine']);
  });

  it('saves a finished step only after the screen shows the next step', async () => {
    const { promise: painted, resolve: showScreen } = Promise.withResolvers<void>();
    const { tasks, store } = await openDeviceRun(painted);
    const step = toDeviceStep('Shower', 'ready');
    const task = { ...toDeviceTask('task-1', 'Shower'), steps: [step] };
    const entry = toSaveEntry('c1b2c3d4-0000-4000-8000-000000000001', 'task-1', 'Shower');
    store.saveTask(task, { entry, itemId: 'task-1' });
    const request = { id: 'task-1', stepId: step.id, timeSpentSeconds: null };
    const { signal } = new AbortController();

    const saving = tasks.markStepDone(request, signal);
    await new Promise(resolve => setTimeout(resolve, 0));
    const statusBefore = store.readTask('task-1')?.steps[0]?.status;
    showScreen();
    await saving;

    expect(statusBefore).toBe('ready');
    expect(store.readTask('task-1')?.steps[0]?.status).toBe('done');
  });

  it('completes "Shower" at 07:10, when its time ran out, although the app opens at 08:00', async () => {
    const { tasks, store } = await openDeviceRun();
    const step = toDeviceStep('Shower', 'ready');
    const task = { ...toDeviceTask('task-1', 'Shower'), steps: [step] };
    const entry = toSaveEntry('c1b2c3d4-0000-4000-8000-000000000001', 'task-1', 'Shower');
    store.saveTask(task, { entry, itemId: 'task-1' });
    const doneAt = '2026-12-17T07:10:00.000Z';
    const request = { id: 'task-1', stepId: step.id, timeSpentSeconds: 600, doneAt };
    const { signal } = new AbortController();

    const result = await tasks.markStepDone(request, signal);

    expect(result).toMatchObject({ type: 'markedDone', task: { lastCompletedAt: doneAt } });
    expect(store.readTask('task-1')).toMatchObject({ status: 'done', lastCompletedAt: doneAt });
  });

  it('keeps a paused run next to a newer run, and replaces only the run that is saved again', async () => {
    const { runs } = await openDeviceRun();
    const morning = toSavedRun(morningRunId, 'Morning routine');
    const evening = toSavedRun(eveningRunId, 'Evening routine');
    const pausedMorning = { ...morning, pausedAt: Date.parse('2026-12-16T07:02:00.000Z') };
    await runs.saveRun(morning);
    await runs.saveRun(evening);

    await runs.saveRun(pausedMorning);
    const { runs: kept } = await runs.readRuns();

    expect(kept).toHaveLength(2);
    expect(kept).toEqual(expect.arrayContaining([pausedMorning, evening]));
  });

  it('keeps the other run when one run is removed', async () => {
    const { runs } = await openDeviceRun();
    await runs.saveRun(toSavedRun(morningRunId, 'Morning routine'));
    await runs.saveRun(toSavedRun(eveningRunId, 'Evening routine'));

    await runs.removeRun(eveningRunId);
    const { runs: kept } = await runs.readRuns();

    expect(kept).toMatchObject([{ name: 'Morning routine' }]);
  });

  it('reads no run after the run is removed', async () => {
    const { runs } = await openDeviceRun();
    await runs.saveRun(toSavedRun(morningRunId, 'Morning routine'));

    await runs.removeRun(morningRunId);

    expect(await runs.readRuns()).toEqual({
      runs: [],
      background: [],
      eventMemory,
      elsewhere: null,
    });
  });

  it('reads no background task before one is saved, and reads back the two it saved', async () => {
    const { runs } = await openDeviceRun();
    const wash = toBackgroundTask('laundry', 'Wash');
    const roast = toBackgroundTask('dinner', 'Roast');
    const { background: atFirst } = await runs.readRuns();

    await runs.saveBackgroundTasks([wash, roast]);

    expect(atFirst).toEqual([]);
    expect(await runs.readRuns()).toMatchObject({ background: [wash, roast] });
  });

  it('replaces the saved background tasks, and keeps the saved run', async () => {
    const { runs } = await openDeviceRun();
    const run = toSavedRun(morningRunId, 'Morning routine');
    const roast = toBackgroundTask('dinner', 'Roast');
    await runs.saveRun(run);
    await runs.saveBackgroundTasks([toBackgroundTask('laundry', 'Wash'), roast]);

    await runs.saveBackgroundTasks([roast]);

    expect(await runs.readRuns()).toEqual({
      runs: [run],
      background: [roast],
      eventMemory,
      elsewhere: null,
    });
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

  it('queues the start and the end of the run of a step, with its task and no routine', async () => {
    const { runs, outbox, queueChange } = await openDeviceRun();
    const run = {
      runId: morningRunId,
      taskId: '4c5d6e7f-8a9b-4c0d-9e1f-2a3b4c5d6e7f',
      stepId: '5d6e7f8a-9b0c-4d1e-8f2a-3b4c5d6e7f8a',
    };

    await runs.recordRunStart({ ...run, startedAt: '2026-12-28T19:00:00.000Z' });
    await runs.recordRunEnd({
      ...run,
      endedAt: '2026-12-28T19:35:00.000Z',
      outcome: 'complete',
      stepRuns: [],
      pauseChanges: [],
      extensions: [],
    });

    const changes = outbox.readQueuedEntries().map(entry => entry.change);
    expect(changes).toMatchObject([
      { type: 'recordRunStart', request: run },
      { type: 'recordRunEnd', request: run },
    ]);
    expect(queueChange).toHaveBeenCalledTimes(2);
  });

  it('sets the last run of the started routine and leaves the other routine without one', async () => {
    const { runs, store } = await openDeviceRun();
    const eveningId = '3b4c5d6e-7f8a-4b9c-8d1e-2f3a4b5c6d7e';
    const morning = {
      id: routineId,
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Morning routine',
      isArchived: false,
      lastRunAt: '2026-12-15T07:00:00.000Z',
      entries: [],
    };
    const evening = { ...morning, id: eveningId, name: 'Evening routine', lastRunAt: null };
    store.replaceWithServerCopy({
      tasks: [],
      routines: [morning, evening],
      taskViews: [],
      playlists: [],
      blocks: [],
      playedTracks: [],
      labels: [],
      ownSounds: [],
      lastTaskRuns: [],
      history: [],
      announcementSettings: { announcesFreeTime: true },
      defaultSound: { sound: 'correct' },
      loadedAt: '2026-12-16T06:00:00.000Z',
    });

    await runs.recordRunStart({
      runId: morningRunId,
      routineId,
      routineName: 'Morning routine',
      startedAt: '2026-12-16T07:00:00.000Z',
    });

    const { routinesById } = store.readSavedEntries();
    expect(routinesById.get(routineId)?.lastRunAt).toBe('2026-12-16T07:00:00.000Z');
    expect(routinesById.get(eveningId)?.lastRunAt).toBeNull();
  });
});
