import { toDayText } from '../task/due-text.helpers';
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

export function toTextOr(emptyText: string) {
  return function toTextValue(text: string | null): HistoryValue {
    const shown = text === null || text === '' ? emptyText : text;
    return toText(shown);
  };
}

export function toYesNo(value: boolean | null): HistoryValue {
  return toText(value === true ? 'Yes' : 'No');
}

export function toRunOutcome(value: 'complete' | 'incomplete' | null): HistoryValue {
  if (value === null) {
    return toText('');
  }

  return toText(value === 'complete' ? 'Done' : 'Incomplete');
}

export function toCount(value: number | null): HistoryValue {
  return toText(value === null ? '' : `${value}`);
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

export function toRepeat(repeat: Repeat | null): HistoryValue {
  if (repeat === null) {
    return toText('No repeat');
  }

  return toText(`Repeats ${toRepeatText(repeat)}`);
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

function toText(text: string): HistoryValue {
  return { type: 'text', text };
}

function toList(items: string[]): HistoryValue {
  return { type: 'list', items };
}

function toStepText({ title, estimateSeconds, loopCount }: HistoryStepValue): string {
  const loops = loopCount === 1 ? '' : ` × ${loopCount}`;
  const length = formatEstimate(estimateSeconds);
  return `${title} · ${length}${loops}`;
}

function toDueText(due: Due | null, today: string): string {
  if (due === null) {
    return 'No due date';
  }

  const time = due.time === null ? '' : ` ${due.time}`;
  const day = toDayText(due.date, today);
  return `${day}${time}`;
}
