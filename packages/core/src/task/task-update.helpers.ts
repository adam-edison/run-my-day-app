import { isEndCountBelowCompletions, keepCompletions } from './repeat-completions.helpers';
import { toRemovedRepeatChange } from './repeat-removal.helpers';
import type {
  TaskEdit,
  TaskEditRefusal,
  TaskUpdateMoment,
  TaskUpdateResult,
} from './task-edit.domain';
import { isDueDayChanged, toPostponeCount } from './postpone.helpers';
import { toPlacedGroups } from './step-tree.helpers';
import { isLockedTaskEdited } from './task-lock.helpers';
import { toCompletionRecord } from './completion-record.helpers';
import { isDoneStepChanged } from './done-step.helpers';
import { keepStepProgress, keepStepSettings, toStatusAfterSteps } from './task-progress.helpers';
import type { Task } from './task.domain';
import type { WholeTaskRequest } from './task-request.domain';

export function toTaskUpdate(
  before: Task,
  request: WholeTaskRequest,
  { previousRepeat, history, now }: TaskUpdateMoment
): TaskUpdateResult {
  const { id, title, status, priority, categoryId, tagIds, notes } = request;
  const { groups, steps, due, repeat } = request;
  const keptFields = {
    priority: priority ?? before.priority,
    notes: notes ?? before.notes,
    announcesResuming: request.announcesResuming ?? before.announcesResuming,
    extraCompletions: request.extraCompletions ?? before.extraCompletions,
  };
  const savedRepeat = due === null ? null : keepCompletions(previousRepeat, repeat);
  const stepEdits = keepStepSettings(before.steps, steps);
  const placedGroups = toPlacedGroups(groups, stepEdits);
  const edit = {
    title,
    categoryId,
    tagIds,
    ...keptFields,
    groups: placedGroups,
    steps: stepEdits,
    due,
    repeat: savedRepeat,
  };
  const [refusal] = findEditRefusals(before, edit);

  if (refusal !== undefined) {
    return { type: 'refused', refusal };
  }

  const requestedStatus = status ?? before.status;
  const savedSteps = keepStepProgress(before, stepEdits, {
    status: requestedStatus,
    groups: placedGroups,
  });
  const savedStatus = toStatusAfterSteps(savedSteps, requestedStatus);
  const isDayChanged = isDueDayChanged(before.due, due, { history, now });
  const postponeCount = toPostponeCount(before, { change: request.postponeChange, isDayChanged });
  const completion = toCompletionRecord({ ...before, postponeCount }, savedStatus, now);
  const removal = toRemovedRepeatChange(before.repeat, savedRepeat);
  const update = {
    ...edit,
    id,
    status: savedStatus,
    steps: savedSteps,
    ...completion,
    ...removal,
  };
  return { type: 'update', update, edit, postponeCount };
}

function findEditRefusals(before: Task, edit: TaskEdit): TaskEditRefusal[] {
  const refusals: [boolean, TaskEditRefusal][] = [
    [isLockedTaskEdited(before, edit), 'taskLocked'],
    [isDoneStepChanged(before.steps, edit.steps), 'doneStepLocked'],
    [isEndCountBelowCompletions(edit.repeat), 'endCountBelowCompletions'],
  ];
  return refusals.flatMap(([isRefused, refusal]) => (isRefused ? [refusal] : []));
}
