import type {
  Label,
  LabelApiInterface,
  LabelColor,
  LabelKind,
  LabelledTask,
  LabelRejection,
  MoveLabelRequest,
  NewLabel,
} from '../label/label.domain';

export type LabelListApiInterface = Pick<LabelApiInterface, 'listLabels' | 'listLabelledTasks'>;

export type LabelChangeApiInterface = Omit<LabelApiInterface, keyof LabelListApiInterface>;

interface LabelScreenContext {
  labels: Label[];
  labelledTasks: LabelledTask[];
}

export type LabelScreenEvent =
  | { type: 'refreshed' }
  | { type: 'loaded'; labels: Label[]; labelledTasks: LabelledTask[] }
  | { type: 'loadFailed' };

export interface LabelScreenMachineTypes {
  context: LabelScreenContext;
  events: LabelScreenEvent;
}

export interface LabelDraft extends Omit<NewLabel, 'parentId'> {
  id: string | null;
}

export type LabelProblem = LabelRejection | 'unconfirmed';

export type LabelChange =
  | { type: 'save'; draft: LabelDraft }
  | { type: 'move'; kind: LabelKind; request: MoveLabelRequest }
  | { type: 'delete'; label: Label };

export interface LabelManageContext {
  draft: LabelDraft | null;
  draftProblem: LabelProblem | null;
  deletedLabel: Label | null;
  deleteProblem: LabelProblem | null;
  nextColor: LabelColor | null;
  change: LabelChange | null;
}

export type LabelManageEvent =
  | { type: 'draftOpened'; draft: LabelDraft }
  | { type: 'draftChanged'; changes: Partial<Pick<LabelDraft, 'name' | 'color'>> }
  | { type: 'draftClosed' }
  | { type: 'saveRequested'; nextColor: LabelColor | null }
  | { type: 'createRequested'; draft: LabelDraft }
  | { type: 'moveRequested'; kind: LabelKind; request: MoveLabelRequest }
  | { type: 'deleteOpened'; label: Label }
  | { type: 'deleteClosed' }
  | { type: 'deleteConfirmed' }
  | { type: 'labelSaved'; label: Label }
  | { type: 'labelMoved' }
  | { type: 'labelDeleted' }
  | { type: 'changeRefused'; problem: LabelProblem };

export interface LabelManageMachineTypes {
  context: LabelManageContext;
  events: LabelManageEvent;
}

export interface LabelManagePieceInput {
  context: LabelManageContext;
  event: LabelManageEvent;
}

export interface LabelManageEffects {
  finishSave: (label: Label) => void;
  finishRefusedMove: (problem: LabelProblem, kind: LabelKind) => void;
}
