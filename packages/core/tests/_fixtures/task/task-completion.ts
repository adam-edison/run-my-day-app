import { applyStepDone, applyTaskCompletion } from '../../../src/sync/task-device-changes.helpers';
import { toTaskProgress } from '../../../src/task/task-progress.helpers';
import type { Task } from '../../../src/task/task';

const moment = {
  history: [
    {
      effectiveFrom: '2026-01-01T00:00:00.000Z',
      dayStartsAt: '04:00',
      timeZoneMode: 'fixed' as const,
      timeZone: 'UTC',
      firstDayOfWeek: 'monday' as const,
    },
  ],
  now: '2026-12-17T08:00:00.000Z',
  routines: [],
};

export function toCleanKitchen(changes: Partial<Task> = {}): Task {
  const step = {
    estimateSeconds: 300,
    loopCount: 1,
    waitForDone: false,
    groupId: null,
    status: 'ready' as const,
    timeSpentSeconds: null,
    finishedRounds: 0,
    finishedLoops: 0,
  };
  return {
    id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
    createdAt: '2026-12-10T10:00:00.000Z',
    lastCompletedAt: null,
    completionCount: 0,
    title: 'Clean kitchen',
    status: 'ready',
    priority: 'none',
    notes: '',
    groups: [],
    steps: [
      { ...step, id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e01', title: 'Dishes' },
      { ...step, id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e02', title: 'Floor' },
    ],
    due: null,
    repeat: null,
    ...changes,
  };
}

export function checkOff(before: Task, stepId: string) {
  const request = { id: before.id, stepId, timeSpentSeconds: null };
  const result = applyStepDone(before, request, moment);
  return toChange(before, result);
}

export function complete(before: Task) {
  const result = applyTaskCompletion(before, moment);
  return toChange(before, result);
}

function toChange(before: Task, result: ReturnType<typeof applyStepDone>) {
  if (result.type !== 'changed') {
    throw new Error(`Expected a changed task instead of ${result.rejection}`);
  }

  const completion = { before: toTaskProgress(before), after: toTaskProgress(result.task) };
  return { task: result.task, completion };
}
