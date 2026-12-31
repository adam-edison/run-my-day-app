import {
  toRoutineEstimateSeconds,
  toRoutineSummaryText,
  toRunTasks,
} from '@run-my-day/core/routine';
import type { TaskAddProblem } from '@run-my-day/core/routine-editor';
import { formatEstimate, toCountText, toTaskEstimateText } from '@run-my-day/core/task';

import { toTaskSaveError } from '../task/task.messages';
import type { AddOption, AddOptionText } from './routine.domain';

export const ADD_ENTRY_TEXTS = {
  formLabel: 'Add a task, routine, or view',
  fieldLabel: 'Task, routine, or view',
  placeholder: 'Search tasks, routines, and views',
  savingMessage: 'Adding task…',
};

const UNCONFIRMED_NEW_TASK = 'The server did not confirm the new task.';

const TASK_ADD_UNCONFIRMED = {
  page: `${UNCONFIRMED_NEW_TASK} Press "${ADD_ENTRY_TEXTS.formLabel}", and then press Enter to try again.`,
  picker: `${UNCONFIRMED_NEW_TASK} Press Enter to try again.`,
};

export function toAddOpenerLabel(title: string): string {
  const typed = title.trim();
  return typed === '' ? ADD_ENTRY_TEXTS.formLabel : `${ADD_ENTRY_TEXTS.formLabel}, ${typed}`;
}

export function toAddPickerTitle(routineName: string): string {
  const name = routineName.trim();
  return name === '' ? 'Add to this routine' : `Add to ${name}`;
}

export function toTaskAddError(
  problem: TaskAddProblem | null,
  isPickerOpen: boolean
): string | null {
  if (problem === null) {
    return null;
  }

  if (problem.type === 'refused') {
    return toTaskSaveError(problem.rejection);
  }

  return isPickerOpen ? TASK_ADD_UNCONFIRMED.picker : TASK_ADD_UNCONFIRMED.page;
}

export function toAddOptionId(option: AddOption): string {
  return toAddOptionText(option).id;
}

export function toAddOptionText(option: AddOption): AddOptionText {
  if ('create' in option) {
    return {
      kind: 'create',
      id: 'create-task',
      name: toCreateTaskText(option.create),
      caption: 'New task',
    };
  }

  if ('task' in option) {
    const { id, title, steps, groups } = option.task;
    return {
      kind: 'task',
      id: `matching-task-${id}`,
      name: title,
      caption: `${toCountText(steps.length, 'step')}, ${toTaskEstimateText(steps, groups)}`,
    };
  }

  if ('view' in option) {
    const { id, name } = option.view;
    const taskCount = toRunTasks(option.view).length;
    const seconds = toRoutineEstimateSeconds([option]);
    const caption = `Task view, ${toCountText(taskCount, 'task')}, ${formatEstimate(seconds)}`;
    return { kind: 'view', id: `matching-view-${id}`, name, caption };
  }

  const { id, name, entries } = option.routine;
  const summary = entries.length === 0 ? 'no tasks yet' : toRoutineSummaryText(entries);
  const caption = `Routine, ${summary}`;
  return { kind: 'routine', id: `matching-routine-${id}`, name, caption };
}

function toCreateTaskText(title: string): string {
  return `Create "${title}"`;
}
