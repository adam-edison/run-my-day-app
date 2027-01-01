import type { StepMusic } from '@run-my-day/core/run-music';
import type {
  StepDraft,
  StepGroupDraft,
  StepGroupDrop,
  StepItem,
  StepMode,
  StepPart,
  StepPastePosition,
  StepPlace,
  StepSplitError,
} from '@run-my-day/core/task-editor';
import type { StartSound } from '@run-my-day/core/task';

import type { UndoControls } from '../form/editor.domain';
import type { NewStep, StepAddResult } from './step-adder.domain';

export interface CopiedStepsInterface {
  getItems(): StepItem[];
  subscribe(listener: () => void): () => void;
  copy(items: StepItem[]): void;
}

export interface StepListProps {
  steps: StepDraft[];
  groups: StepGroupDraft[];
  stepsError: string | null;
  saveError: string | null;
  canEdit: boolean;
  isReadOnly: boolean;
  stepMode: StepMode | null;
  canMarkStepDone: boolean;
  selectedKeys: string[];
  stepActions: StepActions;
  onOpenItem: (key: string) => void;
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

export type StartSoundsChange = (startSounds: StartSound[]) => StartSound[];

interface StepActions {
  copiedItems: StepItem[];
  addStep: (step: NewStep, place: StepPlace | null) => StepAddResult;
  renameStep: (key: string, title: string) => void;
  changeStepEstimate: (key: string, estimateSeconds: number) => void;
  changeStepLoopCount: (key: string, loopCount: number) => void;
  changeStepWaitForDone: (key: string, waitForDone: boolean) => void;
  changeStepAnnouncesStart: (key: string, announcesStart: boolean) => void;
  changeStepStartSounds: (key: string, change: StartSoundsChange) => void;
  changeStepMusic: (key: string, music: StepMusic) => void;
  changeStepRunsInBackground: (key: string, runsInBackground: boolean) => void;
  moveItem: (key: string, place: StepPlace) => void;
  startDrag: () => void;
  stopDrag: () => void;
  endDrag: (key: string, rowKeys: string[], groupDrop: StepGroupDrop | null) => boolean;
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
  renameGroup: (key: string, name: string) => void;
  changeGroupLoopCount: (key: string, loopCount: number) => void;
  groupSelectedSteps: () => void;
  ungroupSelectedGroups: () => void;
  ungroup: (key: string) => void;
  splitStep: (key: string, parts: StepPart[]) => StepSplitError[];
  markStepDone: (key: string, timeSpentSeconds: number | null) => void;
  setStepReady: (key: string) => void;
}
