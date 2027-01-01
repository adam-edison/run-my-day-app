import type { NewTask } from './task.domain';
import { step } from './step.schema';
import { stepGroup } from './step-group.schema';
import { task } from './task.schema';

export const taskColumns = {
  id: task.id,
  title: task.title,
  status: task.status,
  priority: task.priority,
  categoryId: task.categoryId,
  notes: task.notes,
  announcesResuming: task.announcesResuming,
  extraCompletions: task.extraCompletions,
  createdAt: task.createdAt,
  dueDate: task.dueDate,
  dueTime: task.dueTime,
  dueTimeZone: task.dueTimeZone,
  isDueOptional: task.isDueOptional,
  repeat: task.repeat,
  lastCompletedAt: task.lastCompletedAt,
  completionCount: task.completionCount,
  postponeCount: task.postponeCount,
  statusBeforeDone: task.statusBeforeDone,
};

export const stepGroupColumns = {
  id: stepGroup.id,
  taskId: stepGroup.taskId,
  parentGroupId: stepGroup.parentGroupId,
  name: stepGroup.name,
  loopCount: stepGroup.loopCount,
  position: stepGroup.position,
};

export const stepColumns = {
  id: step.id,
  taskId: step.taskId,
  groupId: step.groupId,
  position: step.position,
  title: step.title,
  estimateSeconds: step.estimateSeconds,
  loopCount: step.loopCount,
  waitForDone: step.waitForDone,
  announcesStart: step.announcesStart,
  runsInBackground: step.runsInBackground,
  musicType: step.musicType,
  musicPlaylistId: step.musicPlaylistId,
  status: step.status,
  timeSpentSeconds: step.timeSpentSeconds,
  elapsedSeconds: step.elapsedSeconds,
  finishedOuterRounds: step.finishedOuterRounds,
  finishedRounds: step.finishedRounds,
  finishedLoops: step.finishedLoops,
};

export function toDueColumns(due: NewTask['due']) {
  return {
    dueDate: due?.date ?? null,
    dueTime: due?.time ?? null,
    dueTimeZone: due?.timeZone ?? null,
    isDueOptional: due?.isOptional ?? false,
  };
}
