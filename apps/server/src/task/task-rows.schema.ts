import type { PlaylistTrack } from '@run-my-day/core/playlist';
import { optionalRepeatSchema, type Step, type StepGroup, type Task } from '@run-my-day/core/task';

import { toStepMusic } from '../music-setting/music-setting.schema';
import type { step } from './step.schema';
import type { stepGroup } from './step-group.schema';
import type { stepColumns, stepGroupColumns, taskColumns } from './task-columns.schema';
import type { task } from './task.schema';

export function toStep(
  row: Pick<typeof step.$inferSelect, keyof typeof stepColumns>,
  track: PlaylistTrack | null
): Step {
  const {
    taskId: _taskId,
    position: _position,
    elapsedSeconds,
    finishedOuterRounds,
    musicType,
    musicPlaylistId,
    ...fields
  } = row;
  return {
    ...fields,
    ...(elapsedSeconds === null ? {} : { elapsedSeconds }),
    ...(finishedOuterRounds === 0 ? {} : { finishedOuterRounds }),
    ...toStepMusic({ musicType, musicPlaylistId }, track),
  };
}

export function toStepGroup(
  row: Pick<typeof stepGroup.$inferSelect, keyof typeof stepGroupColumns>
): StepGroup {
  const { taskId: _taskId, parentGroupId, ...fields } = row;
  return parentGroupId === null ? fields : { ...fields, parentGroupId };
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
