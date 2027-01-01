import type { LastTaskRun } from '@run-my-day/core/skipped-task';
import type { Task } from '@run-my-day/core/task';
import { skippedTaskView } from '@run-my-day/core/task-view-picker';

import type { DeviceTaskListClient } from '../../../src/device-data/api/device-task-list.client';
import { toDeviceTask } from './device-entries';
import { toDeviceStep } from './device-routine';
import { everyTaskQuery } from './device-task-list';

export const showerId = '4c5d6e7f-8a9b-4c0d-9e1f-2a3b4c5d6e7f';

export const showerStepId = '5d6e7f8a-9b0c-4d1e-8f2a-3b4c5d6e7f8a';

export function toShower(): Task {
  return { ...toDeviceTask(showerId, 'Shower'), steps: [toDeviceStep('Shower', 'ready')] };
}

export function toSkip(taskId: string, skippedAt: string): LastTaskRun {
  const runId = '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f59';
  return { taskId, runId, playedAt: skippedAt, skip: { reason: 'skipped', skippedAt } };
}

export async function readSkipped(taskList: DeviceTaskListClient): Promise<string[]> {
  const { signal } = new AbortController();
  const query = { ...everyTaskQuery, view: skippedTaskView };
  const { tasks, skippedTasks } = await taskList.readTaskList(
    query,
    { start: 0, end: 100 },
    signal
  );
  const reasons = new Map(skippedTasks.map(({ taskId, reason }) => [taskId, reason]));
  return tasks.map(({ id, title }) => `${title}, ${reasons.get(id)}`);
}
