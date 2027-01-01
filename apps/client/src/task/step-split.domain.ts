import type { DueCalendarSettings } from '@run-my-day/core/due-dialog';
import type { Task } from '@run-my-day/core/task';
import type {
  HistoryEntry,
  StepDraft,
  StepPart,
  StepSplitError,
} from '@run-my-day/core/task-editor';
import type { TaskMenuNotice } from '@run-my-day/core/task-menu';
import type { TaskViewLimit } from '@run-my-day/core/task-view';

import type { UndoControls } from '../form/editor.domain';
import type { StepListProps } from './step.domain';

export interface SplitStep extends StepPart {
  key: string;
}

export interface OpenStepSplit {
  task: Task;
  step: SplitStep;
}

export interface SplitNotice {
  count: number;
  entry: HistoryEntry | undefined;
}

export interface StepSplitSheetProps {
  step: SplitStep | null;
  limit: TaskViewLimit | null;
  onSplit: (parts: StepPart[]) => StepSplitError[];
  onClose: () => void;
}

export interface StepSplitFormProps extends Pick<StepSplitSheetProps, 'limit' | 'onSplit'> {
  step: SplitStep;
}

export interface ShownStepParts {
  parts: StepPart[];
  errors: StepSplitError[];
}

export interface StepPartRowProps {
  part: StepPart;
  place: number;
  error: string | null;
  isTooLong: boolean;
  onRename: (title: string) => void;
  onOpenLength: () => void;
}

export interface StepPartCountProps {
  count: number;
  highestCount: number;
  onChange: (count: number) => void;
}

export interface StepSplitButtonProps {
  step: StepDraft;
  stepActions: StepListProps['stepActions'];
  onOpenTask: () => void;
}

export interface UndoToastProps {
  message: string | null;
  undoLabel: string;
  canUndo: boolean;
  onUndo: () => void;
  onClose: () => void;
}

export interface TaskMenuToastProps {
  notice: TaskMenuNotice | null;
  calendarSettings: DueCalendarSettings;
  undoControls: Pick<UndoControls, 'canUndo' | 'onUndo'>;
  onClose: () => void;
}
