import { isCompletedEarly } from '../task/extra-completion.helpers';
import type { Task } from '../task/task.domain';
import type { DeviceMoment } from './device-changes.domain';

export function withExtraMark<Request extends { isExtra?: true | undefined }>(
  before: Task,
  request: Request,
  { history, now }: DeviceMoment
): Request {
  const [first, ...later] = history;

  if (first === undefined) {
    return request;
  }

  const isEarly = isCompletedEarly(before, { history: [first, ...later], now });
  return isEarly ? { ...request, isExtra: true } : request;
}
