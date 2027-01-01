import type { StepGroupAssignment } from '../activity-log/task-event-schemas.domain';
import { toTimeZonePlace } from '../day-and-time/time-zone.helpers';
import type { StartSoundName } from '../own-sound/start-sound-name.domain';
import { toStartSoundText } from '../own-sound/start-sound-name.helpers';
import { toMonthDayText } from '../task/due-text.helpers';
import { toRepeatText } from '../task/repeat-text.helpers';
import type { Repeat } from '../task/repeat.domain';
import { formatEstimate } from '../task/task-estimate.helpers';
import {
  type Due,
  type StepStatus,
  stepStatusLabels,
  type TaskStatus,
  taskStatusLabels,
} from '../task/task.domain';
import { type TaskPriority, taskPriorityLabels } from '../task/task-priority.domain';
import type { HistoryStepValue, HistoryValue } from './history-screen.domain';
import { toList, toText } from './history-value.helpers';

export function toDueFormat(today: string) {
  return function toDue(due: Due | null): HistoryValue {
    const text = toDueText(due, today);
    return toText(text);
  };
}

export function toStepOrderFormat(titles: Map<string, string>) {
  return function toStepOrder(order: string[] | null): HistoryValue {
    const ids = order ?? [];
    const items = ids.map(id => titles.get(id) ?? '');
    const known = items.filter(item => item !== '');
    return toList(known);
  };
}

export function toStepGroupsFormat(titles: Map<string, string>) {
  return function toStepGroups(value: StepGroupAssignment[] | null): HistoryValue {
    const values = value ?? [];
    const items = values.map(item => toStepGroupItem(item, titles));
    const known = items.filter(item => item !== '');
    return toList(known);
  };
}

export function toTaskStatus(status: TaskStatus | null): HistoryValue {
  return toText(status === null ? '' : taskStatusLabels[status]);
}

export function toStepStatus(status: StepStatus | null): HistoryValue {
  return toText(status === null ? '' : stepStatusLabels[status]);
}

export function toPriority(priority: TaskPriority | null): HistoryValue {
  return toText(taskPriorityLabels[priority ?? 'none']);
}

export function toTags(tags: string[] | null): HistoryValue {
  return tags === null || tags.length === 0 ? toText('No tags') : toList(tags);
}

export function toStartSoundList(sounds: StartSoundName[] | null): HistoryValue {
  const names = (sounds ?? []).map(toStartSoundText);
  return names.length === 0 ? toText('Nothing') : toList(names);
}

export function toRepeat(repeat: Repeat | null): HistoryValue {
  if (repeat === null) {
    return toText('No repeat');
  }
  const text = toRepeatText(repeat);
  return toText(`Repeats ${text}`);
}

export function toLength(seconds: number | null): HistoryValue {
  if (seconds === null) {
    return toText('None');
  }
  const text = formatEstimate(seconds);
  return toText(text);
}

export function toLoops(count: number | null): HistoryValue {
  return toText(`${count ?? ''}`);
}

export function toSteps(steps: HistoryStepValue[] | null): HistoryValue {
  const values = steps ?? [];
  const items = values.map(toStepText);
  return toList(items);
}

function toStepGroupItem(
  { stepId, groupId, outerGroupId }: StepGroupAssignment,
  titles: Map<string, string>
): string {
  const stepTitle = titles.get(stepId) ?? '';
  if (stepTitle === '') {
    return '';
  }
  const groupIds = [outerGroupId, groupId];
  const groupNames = groupIds.map(id => titles.get(id ?? '') ?? '').filter(name => name !== '');
  return groupNames.length === 0 ? stepTitle : `${stepTitle} (${groupNames.join(' › ')})`;
}

function toStepText({ title, estimateSeconds, loopCount }: HistoryStepValue): string {
  const loops = loopCount === 1 ? '' : ` × ${loopCount}`;
  return `${title} · ${formatEstimate(estimateSeconds)}${loops}`;
}

function toDueText(due: Due | null, today: string): string {
  if (due === null) {
    return 'No due date';
  }
  const time = due.time === null ? '' : ` ${due.time}`;
  const place = due.timeZone === undefined ? '' : `, ${toTimeZonePlace(due.timeZone)}`;
  return `${toMonthDayText(due.date, today)}${time}${place}`;
}
