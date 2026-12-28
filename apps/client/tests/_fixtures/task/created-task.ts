import { randomUUID } from 'node:crypto';

import { type CreateTaskInput, freshProgress, type Task } from '@run-my-day/core/task';

export function toCreatedTask({
  title,
  status = 'ready',
  priority = 'none',
  due = null,
  repeat = null,
  categoryId = null,
  tagIds = [],
  operationId,
  stepId,
}: CreateTaskInput): Task {
  const step = {
    id: stepId ?? randomUUID(),
    title,
    estimateSeconds: 300,
    loopCount: 1,
    waitForDone: false,
    groupId: null,
  };
  return {
    id: operationId ?? randomUUID(),
    title,
    status,
    priority,
    notes: '',
    createdAt: new Date().toISOString(),
    groups: [],
    steps: [{ ...step, ...freshProgress }],
    due,
    repeat,
    categoryId,
    tagIds,
    lastCompletedAt: null,
    completionCount: 0,
  };
}
