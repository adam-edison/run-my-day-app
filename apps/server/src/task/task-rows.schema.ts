import { optionalRepeatSchema, type Step, type Task } from '@run-my-day/core/task';

import type { step } from './step.schema';
import type { stepColumns, taskColumns } from './task-columns.schema';
import type { task } from './task.schema';

export function toStep(row: Pick<typeof step.$inferSelect, keyof typeof stepColumns>): Step {
  const { taskId: _taskId, position: _position, ...fields } = row;
  return fields;
}

export function toTask(
  {
    createdAt,
    dueDate,
    dueTime,
    dueTimeZone,
    isDueOptional,
    repeat,
    lastCompletedAt,
    statusBeforeDone,
    ...fields
  }: Pick<typeof task.$inferSelect, keyof typeof taskColumns>,
  parts: Pick<Task, 'groups' | 'steps' | 'tagIds'>
): Task {
  const time = dueTime?.slice(0, 5) ?? null;
  const zoneFields = dueTimeZone === null ? {} : { timeZone: dueTimeZone };
  const due =
    dueDate === null ? null : { date: dueDate, time, ...zoneFields, isOptional: isDueOptional };
  return {
    ...fields,
    createdAt: createdAt.toISOString(),
    ...parts,
    due,
    repeat: optionalRepeatSchema.parse(repeat),
    lastCompletedAt: lastCompletedAt?.toISOString() ?? null,
    statusBeforeDone: statusBeforeDone ?? undefined,
  };
}
