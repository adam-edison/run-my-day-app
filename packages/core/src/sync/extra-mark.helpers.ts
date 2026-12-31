import { isCompletedEarly } from '../task/extra-completion.helpers';
import type { UpdateTaskRequest } from '../task/task-request.domain';
import type { Task } from '../task/task.domain';
import type { DeviceMoment } from './device-changes.domain';
import { withPostponeChange } from './task-postpone.helpers';

export function withExtraMark<Request extends { isExtra?: true | undefined }>(
  before: Pick<Task, 'due' | 'extraCompletions'>,
  request: Request,
  moment: Pick<DeviceMoment, 'history' | 'now'>
): Request {
  return isCompletedEarly(before, moment) ? { ...request, isExtra: true } : request;
}

export function withSaveMarks(
  before: Task,
  request: UpdateTaskRequest,
  moment: Pick<DeviceMoment, 'history' | 'now'>
): UpdateTaskRequest {
  const counted = withPostponeChange(before, request, moment);
  const { steps, stepChanges, due = before.due } = request;

  if (steps === undefined && stepChanges === undefined) {
    return counted;
  }

  const extraCompletions = request.extraCompletions ?? before.extraCompletions;
  return withExtraMark({ due, extraCompletions }, counted, moment);
}
