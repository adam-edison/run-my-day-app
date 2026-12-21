import type { StepDraft, StepItem, StepPastePosition } from '@run-my-day/core/task-editor';

import type { StepListProps } from './step.domain';

interface StepSelection {
  steps: StepDraft[];
  items: StepItem[];
  groupCount: number;
  isAllSelected: boolean;
  isGroupingAllowed: boolean;
  isPasteAllowed: (position: StepPastePosition) => boolean;
}

export interface StepListBarProps {
  isSelecting: boolean;
  isInserting: boolean;
  undoControls: StepListProps['undoControls'];
  selection: StepSelection;
  copiedItems: StepItem[];
  canEdit: boolean;
  canEditSteps: boolean;
  actions: StepListProps['stepActions'];
  onDelete: () => void;
}

export interface StepSelectionBarProps extends Pick<
  StepListBarProps,
  'undoControls' | 'selection' | 'copiedItems' | 'canEdit' | 'onDelete'
> {
  onSelectAll: () => void;
  onSelectNone: () => void;
  onCopy: () => void;
  onPaste: (position: StepPastePosition) => void;
  onGroup: () => void;
  onUngroup: () => void;
  onDone: () => void;
}

export interface PasteMenuProps {
  isOpen: boolean;
  selection: StepSelection;
  onPaste: (position: StepPastePosition) => void;
  onClose: () => void;
}

export interface StepGroupButtonProps {
  canEdit: boolean;
  canGroup: boolean;
  selectedGroupCount: number;
  onGroup: () => void;
  onUngroup: () => void;
}
