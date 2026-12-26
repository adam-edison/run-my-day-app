import { applyTaskSave } from '../../../src/sync/task-device-changes.helpers';
import type { Task } from '../../../src/task/task';

export const saveMoment = { history: [], now: '2026-12-17T08:00:00.000Z', routines: [] };

export function toTwoDeviceStep(
  id: string,
  title: string,
  groupId: string | null = null
): Task['steps'][number] {
  return {
    id,
    title,
    estimateSeconds: 300,
    loopCount: 1,
    waitForDone: false,
    groupId,
    status: 'ready',
    timeSpentSeconds: null,
    finishedRounds: 0,
    finishedLoops: 0,
  };
}

export function toTwoDeviceTask(
  title: string,
  steps: Task['steps'],
  groups: Task['groups'] = []
): Task {
  return {
    id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
    createdAt: '2026-12-10T10:00:00.000Z',
    lastCompletedAt: null,
    completionCount: 0,
    title,
    status: 'ready',
    priority: 'none',
    notes: '',
    groups,
    steps,
    due: null,
    repeat: null,
  };
}

export function saveOnServer(
  task: Task,
  change: Omit<Parameters<typeof applyTaskSave>[1], 'id' | 'editEventId'>
) {
  const result = applyTaskSave(task, { id: task.id, editEventId: null, ...change }, saveMoment);

  if (result.type !== 'changed') {
    throw new Error(`Expected a changed task instead of ${JSON.stringify(result)}`);
  }

  return result.task;
}

export function toStepTitles(task: Task): string[] {
  return task.steps.map(step => step.title);
}
