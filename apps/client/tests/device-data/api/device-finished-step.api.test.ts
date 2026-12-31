import type { OutboxEntry } from '@run-my-day/core/sync';
import { describe, expect, it, vi } from 'vitest';

import { startSync } from '../../../../../packages/core/tests/_fixtures/sync/sync-fakes';
import { toDeviceTask } from '../../_fixtures/device-data/device-entries';
import { openAccount, openHeldCopies } from '../../_fixtures/device-data/held-copies';
import { openCountedDevice } from '../../_fixtures/device-data/counted-device';

const { signal } = new AbortController();

describe('a finished step on the device database', () => {
  it('reads only the task of the step from a device with 1,000 tasks', async () => {
    const device = await openCountedDevice(1000);
    const [task] = device.store.readTasks();
    device.reads.length = 0;

    const result = await device.taskApi.markStepDone(
      { id: task!.id, stepId: task!.steps[0]!.id, timeSpentSeconds: 60 },
      signal
    );

    const taskCount = device.reads
      .filter(({ sql }) => sql.includes('"task" from "task"'))
      .reduce((count, { rowCount }) => count + rowCount, 0);
    expect(result.type).toBe('markedDone');
    expect(taskCount).toBe(1);
    expect(device.queueChange).toHaveBeenCalledExactlyOnceWith(task!.id);
  });

  it('reads the announcement texts of the changed task only, and drops the ones of a done task', async () => {
    const device = await openCountedDevice(1000);
    const [task] = device.store.readTasks();
    const before = await device.speechTextApi.listRunnableTexts(signal);
    const request = { id: task!.id, stepId: task!.steps[0]!.id, timeSpentSeconds: 60 };
    await device.taskApi.markStepDone(request, signal);
    device.reads.length = 0;

    const after = await device.speechTextApi.listRunnableTexts(signal, task!.id);

    const textCount = device.reads
      .filter(({ sql }) => sql.startsWith('select') && sql.includes('"speech_texts"'))
      .reduce((count, { rowCount }) => count + rowCount, 0);
    expect(textCount).toBe(1);
    expect(before).toContain(`Resuming ${task!.title}`);
    expect(after).toEqual(before.filter(text => !text.endsWith(task!.title)));
  });

  it('reads the texts of every task again after a day change', async () => {
    const device = await openCountedDevice(3);
    const [task] = device.store.readTasks();
    await device.speechTextApi.listRunnableTexts(signal);
    device.clock.moment = '2026-12-18T15:00:00.000Z';
    device.reads.length = 0;

    await device.speechTextApi.listRunnableTexts(signal, task!.id);

    const textReads = device.reads.filter(
      ({ sql }) => sql.startsWith('select') && sql.includes('"speech_texts"')
    );
    expect(textReads.map(({ rowCount }) => rowCount)).toEqual([3]);
  });

  it('sends the step, keeps the task as the server answers it, and downloads no other task', async () => {
    const device = await openCountedDevice(3);
    const [task] = device.store.readTasks();
    const completedAt = '2026-12-17T08:00:01.500Z';
    vi.spyOn(device.server.taskApi, 'markStepDone').mockImplementation(async () => {
      const finished = device.store.readTask(task!.id)!;
      return { type: 'markedDone', task: { ...finished, lastCompletedAt: completedAt } };
    });
    const readCopy = vi.spyOn(device.server.apis.deviceCopyApi, 'readCopy');
    const sync = startSync(device.outbox, device.syncServer);
    await vi.waitFor(() => expect(readCopy).toHaveBeenCalledTimes(1));
    await vi.waitFor(() => expect(sync.getSnapshot().value).toBe('idle'), { timeout: 3000 });

    const request = { id: task!.id, stepId: task!.steps[0]!.id, timeSpentSeconds: 60 };
    await device.taskApi.markStepDone(request, signal);
    sync.send({ type: 'changeQueued' });
    await vi.waitFor(async () => expect(await device.outbox.readQueuedEntries()).toEqual([]));
    await vi.waitFor(() => expect(sync.getSnapshot().value).toBe('idle'), { timeout: 3000 });

    expect(device.store.readTask(task!.id)?.lastCompletedAt).toBe(completedAt);
    expect(device.events).not.toContainEqual(['copyReplaced', task!.id]);
    expect(readCopy).toHaveBeenCalledTimes(1);
  });

  it('reports a changed task when the server answers the step with another title', async () => {
    const device = await openCountedDevice(3);
    const [task] = device.store.readTasks();
    const request = { id: task!.id, stepId: task!.steps[0]!.id, timeSpentSeconds: 60 };
    vi.spyOn(device.server.taskApi, 'markStepDone').mockResolvedValue({
      type: 'markedDone',
      task: { ...task!, title: 'Title from the laptop' },
    });
    await device.taskApi.markStepDone(request, signal);
    const [entry] = await device.outbox.readQueuedEntries();

    const result = await device.syncServer.sendEntry(entry!, signal);

    expect(result).toEqual({ type: 'copyCurrent' });
    expect(device.store.readTask(task!.id)?.title).toBe('Title from the laptop');
    expect(device.events).toEqual([['copyReplaced', task!.id]]);
  });

  it('keeps the newer title on the device when you renamed the task before the answer came', async () => {
    const device = await openCountedDevice(1);
    const [task] = device.store.readTasks();
    const [step] = task!.steps;
    vi.spyOn(device.server.taskApi, 'markStepDone').mockResolvedValue({
      type: 'markedDone',
      task: task!,
    });
    const entry: OutboxEntry = {
      id: 'a1b2c3d4-0000-4000-8000-000000000001',
      change: {
        type: 'markStepDone',
        request: { id: task!.id, stepId: step!.id, timeSpentSeconds: 60 },
      },
    };
    const rename: OutboxEntry = {
      id: 'a1b2c3d4-0000-4000-8000-000000000002',
      change: { type: 'updateTask', request: { id: task!.id, title: 'New', editEventId: null } },
    };
    device.store.saveTask(task!, { entry, itemId: task!.id });
    device.store.saveTask({ ...task!, title: 'New' }, { entry: rename, itemId: task!.id });

    const result = await device.syncServer.sendEntry(entry, signal);

    expect(result).toEqual({ type: 'sent' });
    expect(device.store.readTask(task!.id)?.title).toBe('New');
  });

  it('keeps the finished task out of the account that signs in before the answer comes', async () => {
    const device = await openHeldCopies([toDeviceTask('a', 'Pay rent')]);
    const nextAccount = await openAccount();
    const entry: OutboxEntry = {
      id: 'a1b2c3d4-0000-4000-8000-000000000001',
      change: {
        type: 'markStepDone',
        request: { id: 'a', stepId: 'step-1', timeSpentSeconds: 60 },
      },
    };
    vi.spyOn(device.server.taskApi, 'markStepDone').mockImplementation(async () => {
      device.deviceData.signInWith(nextAccount);
      return { type: 'markedDone', task: toDeviceTask('a', 'Pay rent') };
    });

    const result = await device.syncServer.sendEntry(entry, signal);

    expect(result).toEqual({ type: 'sent' });
    expect(nextAccount.store.readTasks()).toEqual([]);
  });

  it('downloads no tasks for the record of the end of a run', async () => {
    const device = await openCountedDevice(1);
    const entry: OutboxEntry = {
      id: 'a1b2c3d4-0000-4000-8000-000000000001',
      change: {
        type: 'recordRunEnd',
        request: {
          runId: 'b1b2c3d4-0000-4000-8000-000000000001',
          routineId: 'c1b2c3d4-0000-4000-8000-000000000001',
          routineName: 'Morning',
          endedAt: '2026-12-17T08:30:00.000Z',
          outcome: 'complete',
          doneStepCount: 1,
          stepRuns: [],
          pauseChanges: [],
          extensions: [],
        },
      },
    };

    const result = await device.syncServer.sendEntry(entry, signal);

    expect(result).toEqual({ type: 'copyCurrent' });
  });
});
