import type {
  StepDraft,
  StepGroupDraft,
  StepItem,
  StepMode,
  StepPastePosition,
  StepPlace,
} from '@run-my-day/core/task-editor';

import type { UndoControls } from '../form/editor.domain';

export interface CopiedStepsInterface {
  getItems(): StepItem[];
  subscribe(listener: () => void): () => void;
  copy(items: StepItem[]): void;
}

export interface AddStepRowProps {
  onAddStep: () => void;
  onAddGroup: () => void;
}

export interface StepListProps {
  steps: StepDraft[];
  groups: StepGroupDraft[];
  stepsError: string | null;
  canEdit: boolean;
  isReadOnly: boolean;
  stepMode: StepMode | null;
  canMarkStepDone: boolean;
  selectedKeys: string[];
  stepActions: StepActions;
  undoControls: UndoControls;
}

export interface StepInsertBarProps {
  onCancel: () => void;
}

export interface StepDoneCheckboxProps {
  name: string;
  isDone: boolean;
  canMarkDone: boolean;
  onPress: () => void;
}

export interface StepListDialogsProps {
  steps: StepDraft[];
  groups: StepGroupDraft[];
  stepActions: StepListProps['stepActions'];
  estimateStepKey: string | null;
  loopsKey: string | null;
  doneStepKey: string | null;
  onClose: () => void;
}

interface StepActions {
  copiedItems: StepItem[];
  addStep: () => string;
  insertStep: (place: StepPlace) => string;
  renameStep: (key: string, title: string) => void;
  changeStepEstimate: (key: string, estimateSeconds: number) => void;
  changeStepLoopCount: (key: string, loopCount: number) => void;
  changeStepWaitForDone: (key: string, waitForDone: boolean) => void;
  moveItem: (key: string, place: StepPlace) => void;
  startDrag: () => void;
  endDrag: (key: string, rowKeys: string[]) => void;
  startSelecting: () => void;
  stopSelecting: () => void;
  startInserting: () => void;
  stopInserting: () => void;
  toggleStep: (key: string) => void;
  selectAll: () => void;
  selectNone: () => void;
  copySteps: () => void;
  pasteSteps: (position: StepPastePosition) => void;
  deleteSelectedSteps: () => void;
  addGroup: () => string;
  renameGroup: (key: string, name: string) => void;
  changeGroupLoopCount: (key: string, loopCount: number) => void;
  groupSelectedSteps: () => void;
  ungroupSelectedGroups: () => void;
  ungroup: (key: string) => void;
  markStepDone: (key: string, timeSpentSeconds: number | null) => void;
}
