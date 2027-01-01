import type { TaskListItem } from '@run-my-day/core/task-screen';
import type { LimitParts, LimitUse, TaskViewLimit, TooLongStep } from '@run-my-day/core/task-view';

import type { TaskMoveHandler } from '../task-view/task-view.domain';

export type TaskListEntry =
  | { type: 'task'; task: TaskListItem; isStriped: boolean }
  | { type: 'tooLongStep'; step: TooLongStep }
  | { type: 'tooLong' }
  | { type: 'within' }
  | { type: 'afterLimit' }
  | { type: 'notDue' };

export interface TaskListProps {
  parts: LimitParts<TaskListItem>;
  limitUse: LimitUse | null;
  fittingLimit: TaskViewLimit | null;
  onRaiseLimit: (limit: TaskViewLimit) => void;
  moveTask: TaskMoveHandler | null;
  highlightedId: string | null;
  onEndReached: () => void;
  onHoldTask: (task: TaskListItem) => void;
  onSplitStep: (step: TooLongStep) => void;
}

export interface TaskRowSideProps extends Pick<TaskListItem, 'dueText' | 'dueStatus' | 'status'> {
  timeText: string | null;
}

export interface TaskListRowProps {
  task: TaskListItem;
  timeText: string | null;
  isStriped: boolean;
  isHighlighted: boolean;
  onMove: ((offset: number) => void) | null;
  onHold: () => void;
}
