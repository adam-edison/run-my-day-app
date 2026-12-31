import { describe, expect, it, vi } from 'vitest';

import { SignedInAuthenticationClientFake } from '../../../../server/tests/_fakes/authentication/authentication-client.fake';
import {
  openDevice,
  startListeningServer,
} from '../../../../server/tests/_fixtures/device-sync/listening-server';
import { openDeviceWithExtraTask } from '../../_fixtures/device-data/device-extra-task';
import { startSyncedDevice } from '../../_fixtures/device-data/synced-device';

const userId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
const taskId = '6e9d7c1f-9e4b-4b54-9e3f-1b2a5a8b0d22';
const stepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e01';
const { signal } = new AbortController();

describe('extra completions on the device', () => {
  it('keeps the due date of an early completion, and marks it as extra for the server', async () => {
    const due = { date: '2026-12-20', time: null, isOptional: false };
    const { tasks, store, outbox } = await openDeviceWithExtraTask(taskId, due);

    await tasks.completeTask({ id: taskId }, signal);
    await tasks.markStepDone({ id: taskId, stepId: 'Sit', timeSpentSeconds: null }, signal);

    expect(store.readTask(taskId)).toMatchObject({ status: 'ready', due, completionCount: 2 });
    expect(outbox.readQueuedEntries().map(({ change }) => change)).toMatchObject([
      { type: 'completeTask', request: { id: taskId, isExtra: true } },
      { type: 'markStepDone', request: { id: taskId, isExtra: true } },
    ]);
  });

  it('marks a save that deletes a step before the due date as extra for the server', async () => {
    const due = { date: '2026-12-20', time: null, isOptional: false };
    const { tasks, outbox } = await openDeviceWithExtraTask(taskId, due);
    const added = [{ id: stepId, title: 'Bow', estimateSeconds: 60 }];
    const stepChanges = {
      groups: { added: [], changed: [], deletedIds: [] },
      steps: { added, changed: [], deletedIds: ['Sit'] },
    };

    await tasks.saveTask({ id: taskId, editEventId: null, stepChanges }, signal);

    expect(outbox.readQueuedEntries().at(-1)?.change).toMatchObject({
      type: 'updateTask',
      request: { id: taskId, isExtra: true },
    });
  });

  it('sends a completion on the due date without the extra mark', async () => {
    const due = { date: '2026-12-16', time: null, isOptional: false };
    const { tasks, store, outbox } = await openDeviceWithExtraTask(taskId, due);

    await tasks.completeTask({ id: taskId }, signal);

    expect(store.readTask(taskId)).toMatchObject({ status: 'done' });
    expect(outbox.readQueuedEntries().at(-1)?.change).toEqual({
      type: 'completeTask',
      request: { id: taskId },
    });
  });

  it('gets the setting that another device turned on', async () => {
    const authenticationClient = new SignedInAuthenticationClientFake({ id: userId });
    const origin = await startListeningServer({ authenticationClient });
    const laptop = openDevice(origin, { userId, clientId: 'laptop' });
    const { id } = await laptop.createTask('Meditate');
    const { store } = await startSyncedDevice(origin);
    await vi.waitFor(() => expect(store.readTasks()).toMatchObject([{ title: 'Meditate' }]));

    await laptop.send('tasks/update', { id, extraCompletions: true });

    await vi.waitFor(
      () => expect(store.readTasks()).toMatchObject([{ id, extraCompletions: true }]),
      { timeout: 2000 }
    );
  }, 4000);
});
