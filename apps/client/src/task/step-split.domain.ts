import type { Task } from '@run-my-day/core/task';
import type { HistoryEntry, StepDraft, StepPart } from '@run-my-day/core/task-editor';
import type { TaskViewLimit } from '@run-my-day/core/task-view';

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
  onSplit: (parts: StepPart[]) => string[];
  onClose: () => void;
}

export interface StepSplitFormProps extends Pick<StepSplitSheetProps, 'limit' | 'onSplit'> {
  step: SplitStep;
}

export interface ShownStepParts {
  parts: StepPart[];
  error: string | null;
}

export interface StepPartRowProps {
  part: StepPart;
  place: number;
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
