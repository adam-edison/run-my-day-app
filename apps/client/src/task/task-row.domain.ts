import type { TaskListItem } from '@run-my-day/core/task-screen';
import type { ReactNode } from 'react';

import { fontSize, spacing } from '../theme/theme.domain';

export type TaskSummary = Pick<
  TaskListItem,
  | 'id'
  | 'title'
  | 'status'
  | 'priority'
  | 'steps'
  | 'groups'
  | 'dueStatus'
  | 'dueText'
  | 'repeatText'
  | 'repeatEndText'
>;

export interface TaskItemProps {
  task: TaskSummary;
  indent: number;
}

export interface TaskRowProps {
  task: TaskSummary;
  leading?: ReactNode;
  isLinkDisabled?: boolean;
}

export type TaskRowDetailsProps = Pick<TaskRowProps, 'task'>;

export type TaskRowDueProps = Pick<TaskSummary, 'dueText' | 'dueStatus'>;

export type RepeatLabelProps = Pick<TaskSummary, 'repeatText'>;

export const taskRowTitleHeight = 20;

export const taskRowDetailHeight = 18;

export const taskRowDetailText = { fontSize: fontSize.caption, lineHeight: taskRowDetailHeight };

export const taskRowLineGap = 3;

const taskRowPaddingAndBorder = 18;

export const TASK_ROW_HEIGHT =
  taskRowTitleHeight + 2 * (taskRowLineGap + taskRowDetailHeight) + taskRowPaddingAndBorder;

export const TASK_ITEM_HEIGHT = TASK_ROW_HEIGHT + spacing.sm;
