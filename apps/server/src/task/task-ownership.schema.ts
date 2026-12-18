import { and, eq, inArray, sql } from 'drizzle-orm';

import { step } from './step.schema';
import { task } from './task.schema';

export function ownedTask(id: string, userId: string) {
  const matchesId = eq(task.id, id);
  const ownedByUser = eq(task.userId, userId);
  return and(matchesId, ownedByUser);
}

export function ownedTasks(ids: string[], userId: string) {
  const matchesIds = inArray(task.id, ids);
  const ownedByUser = eq(task.userId, userId);
  return and(matchesIds, ownedByUser);
}

export function ownedStepsOf(taskId: string | typeof task.id, userId: string) {
  const belongsToTask = eq(step.taskId, taskId);
  const ownedByUser = eq(step.userId, userId);
  return and(belongsToTask, ownedByUser);
}

export function ownedOperation(operationId: string | undefined, userId: string) {
  const matchesOperation =
    operationId === undefined ? sql`false` : eq(task.operationId, operationId);
  const ownedByUser = eq(task.userId, userId);
  return and(matchesOperation, ownedByUser);
}
