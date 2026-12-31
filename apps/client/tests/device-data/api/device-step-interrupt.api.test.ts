import { describe, expect, it, vi } from 'vitest';

import { openDeviceTasks } from '../../_fixtures/device-data/device-tasks';
import { startSyncServer } from '../../_fixtures/device-data/sync-server';
import { toDeviceTask } from '../../_fixtures/device-data/device-entries';

const taskId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
const draftId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
const draft = {
  id: draftId,
  title: 'Draft',
  estimateSeconds: 1800,
  loopCount: 1,
  waitForDone: false,
  groupId: null,
  status: 'ready' as const,
  timeSpentSeconds: null,
  finishedRounds: 0,
  finishedLoops: 0,
};
const report = { ...toDeviceTask(taskId, 'Write report'), steps: [draft] };
const request = { id: taskId, stepId: draftId, elapsedSeconds: 720, completionCount: 0 };

describe('an interrupted step on the device', () => {
  it('keeps 12 min elapsed on the device, and queues the change for the server', async () => {
    const { client, store, outbox, queueChange } = await openDeviceTasks([report]);
    const { signal } = new AbortController();

    const result = await client.interruptStep(request, signal);

    expect(result.type).toBe('interrupted');
    expect(store.readTask(taskId)?.steps[0]).toMatchObject({
      status: 'interrupted',
      elapsedSeconds: 720,
    });
    expect(outbox.readQueuedEntries().map(({ change }) => change)).toEqual([
      { type: 'interruptStep', request },
    ]);
    expect(queueChange).toHaveBeenCalledTimes(1);
  });

  it('is sent to the server with its outbox entry ID as the change ID', async () => {
    const receive = vi.fn();
    const syncServer = await startSyncServer(async (url, body) => {
      receive(url, body);
      return { status: 200, body: { json: report } };
    });
    const id = 'a1b2c3d4-0000-4000-8000-000000000001';
    const { signal } = new AbortController();

    const result = await syncServer.sendEntry(
      { id, change: { type: 'interruptStep', request } },
      signal
    );

    expect(result).toEqual({ type: 'sent' });
    expect(receive.mock.calls).toEqual([
      ['/rpc/tasks/interruptStep', { json: { ...request, changeId: id } }],
    ]);
  });
});
