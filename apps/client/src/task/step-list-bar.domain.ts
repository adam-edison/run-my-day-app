import type { StepDraft } from '@run-my-day/core/task-editor';

import type { StepListProps } from './step.domain';

export interface StepListBarProps {
  isSelecting: boolean;
  isInserting: boolean;
  undoControls: StepListProps['undoControls'];
  selectedSteps: StepDraft[];
  selectedGroupCount: number;
  stepCount: number;
  copiedStepCount: number;
  canEdit: boolean;
  canEditSteps: boolean;
  actions: StepListProps['stepActions'];
  onDelete: () => void;
}
