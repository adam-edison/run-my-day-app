import type { StepDraft, StepItem, StepPastePosition } from '@run-my-day/core/task-editor';

import type { UndoControls } from '../form/editor.domain';
import type { StepListProps } from './step.domain';

interface StepSelection {
  steps: StepDraft[];
  items: StepItem[];
  groupCount: number;
  isAllSelected: boolean;
  isGroupingAllowed: boolean;
  isPasteAllowed: (position: StepPastePosition) => boolean;
}

export type StepSelectionToolsProps = Pick<
  StepListProps,
  'groups' | 'steps' | 'selectedKeys' | 'canEdit' | 'stepActions' | 'undoControls'
>;

export interface StepSelectionBarProps {
  undoControls: UndoControls;
  selection: StepSelection;
  copiedItems: StepItem[];
  canEdit: boolean;
  onSelectAll: () => void;
  onSelectNone: () => void;
  onCopy: () => void;
  onDelete: () => void;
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
