import { formatEstimate, type Task } from '@run-my-day/core/task';
import {
  type LimitUse,
  type TaskViewLimit,
  toLimitedTaskSeconds,
  toLimitSeconds,
  toLimitText,
  type TooLongStep,
} from '@run-my-day/core/task-view';

const SECONDS_PER_MINUTE = 60;

export const TOO_LONG_TITLE = 'Longer than the limit';

export const WITHIN_LIMIT_TITLE = 'Within the limit';

export const AFTER_LIMIT_TITLE = 'After the limit';

export const OTHER_DAYS_TITLE = 'Other days';

export function toLimitUseText({ limit, used }: LimitUse): string {
  const limitText = toLimitText(limit);

  if (limit.unit === 'tasks') {
    return `${used} of ${limitText}`;
  }

  const minutes = used / SECONDS_PER_MINUTE;
  const usedText = Number.isInteger(minutes) ? String(minutes) : formatEstimate(used);
  return `${usedText} of ${limitText}`;
}

export function toLimitEndText({ limit, used, nextSeconds }: LimitUse): string | null {
  if (nextSeconds === null) {
    return null;
  }

  const left = toLimitSeconds(limit) - used;
  return `${formatEstimate(left)} left, next needs ${formatEstimate(nextSeconds)}`;
}

export function toTaskTimeText(task: Task, limit: TaskViewLimit | null): string | null {
  if (limit?.unit !== 'minutes') {
    return null;
  }

  const seconds = toLimitedTaskSeconds(task, limit);
  return formatEstimate(seconds);
}

export function toRaiseLimitText(limit: TaskViewLimit): string {
  return `Raise limit to ${toLimitText(limit)}`;
}

export function toTooLongRowLabel(step: TooLongStep): string {
  const { stepTitle, estimateSeconds } = step;
  const time = formatEstimate(estimateSeconds);
  return [stepTitle, toOtherTaskTitle(step), time, 'longer than the limit']
    .filter(part => part !== null)
    .join(', ');
}

export function toOtherTaskTitle({ stepTitle, taskTitle }: TooLongStep): string | null {
  return taskTitle === stepTitle ? null : taskTitle;
}
