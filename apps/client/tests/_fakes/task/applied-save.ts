import { randomUUID } from 'node:crypto';

import { withPostponeChange } from '@run-my-day/core/sync';
import {
  type CompletionMoment,
  isEndCountBelowCompletions,
  keepStepProgress,
  keepStepSettings,
  restartCompletedTask,
  type Task,
  toCompletionRecord,
  toPlacedGroups,
  toStatusAfterSteps,
  toWholeTaskRequest,
  type UpdateTaskRequest,
} from '@run-my-day/core/task';

import { toSavedRepeat } from './saved-repeat';

export function applySave(
  task: Task,
  request: UpdateTaskRequest,
  moment: CompletionMoment
): 'saved' | 'endCountBelowCompletions' {
  const { postponeChange = 0 } = withPostponeChange(task, request, moment);
  task.postponeCount = Math.max(0, (task.postponeCount ?? 0) + postponeChange);
  const save = toWholeTaskRequest(task, request);
  const repeat = toSavedRepeat(task, save);
  if (isEndCountBelowCompletions(repeat)) {
    return 'endCountBelowCompletions';
  }

  const requestedStatus = request.status ?? task.status;
  const before = { ...task };
  const stepEdits = keepStepSettings(task.steps, save.steps);
  const steps = keepStepProgress(task, stepEdits, {
    status: requestedStatus,
    groups: save.groups,
  });
  task.title = save.title;
  task.priority = save.priority ?? task.priority;
  task.notes = save.notes ?? task.notes;
  Object.assign(task, toSavedSettings(task, save));
  task.categoryId = save.categoryId === undefined ? task.categoryId : save.categoryId;
  task.tagIds = save.tagIds ?? task.tagIds;
  task.due = save.due;
  task.groups = toPlacedGroups(save.groups, save.steps);
  task.steps = steps.map(({ id, groupId = null, ...step }) => ({
    id: id ?? randomUUID(),
    groupId,
    ...step,
  }));
  const savedStatus = toStatusAfterSteps(task.steps, requestedStatus);
  Object.assign(task, toCompletionRecord(task, savedStatus, moment.now));
  task.status = savedStatus;
  task.repeat = repeat;
  Object.assign(task, restartCompletedTask({ before, completed: task }, moment));
  return 'saved';
}

function toSavedSettings(task: Task, save: ReturnType<typeof toWholeTaskRequest>) {
  return {
    announcesResuming: save.announcesResuming ?? task.announcesResuming,
    extraCompletions: save.extraCompletions ?? task.extraCompletions,
  };
}
