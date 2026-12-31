import type {
  CreateLabelRequest,
  DeleteLabelRequest,
  Label,
  LabelChangeResult,
  LabelColor,
  LabelKind,
  LabelledTask,
  LabelRow,
  MoveLabelRequest,
  UpdateLabelRequest,
} from '@run-my-day/core/label';
import type { LabelDraft, LabelProblem } from '@run-my-day/core/label-screen';
import type { OutboxChange } from '@run-my-day/core/sync';
import type { ReactNode } from 'react';

import type { ServerConnectionInterface } from '../server-connection/server-connection.domain';
import type { LabelSpot } from './label-spot.domain';

export interface LabelApiClientInput {
  serverConnection: ServerConnectionInterface;
}

export type LabelServerRejection =
  'invalid' | 'notFound' | 'moveRefused' | 'unauthorized' | 'forbidden';

export type LabelServerResult =
  { type: 'saved' } | { type: 'rejected'; rejection: LabelServerRejection };

type LabelSend<Request> = (request: Request, signal: AbortSignal) => Promise<LabelServerResult>;

export interface LabelServerInterface {
  createLabel: LabelSend<CreateLabelRequest>;
  updateLabel: LabelSend<UpdateLabelRequest>;
  moveLabel: LabelSend<MoveLabelRequest>;
  deleteLabel: LabelSend<DeleteLabelRequest>;
}

export interface LabelChangeInput {
  itemId: string;
  change: Extract<
    OutboxChange,
    { type: 'createLabel' | 'updateLabel' | 'moveLabel' | 'deleteLabel' }
  >;
  signal: AbortSignal;
  apply: (labels: Label[]) => LabelChangeResult;
}

export interface LoadedLabels {
  phase: 'loading' | 'loadFailed' | 'ready' | 'refreshing';
  labels: Label[];
  labelledTasks: LabelledTask[];
  taskCounts: Record<string, number>;
  refresh: () => void;
}

export interface LabelManageInput {
  labelledTasks: LabelledTask[];
  onSaved?: (label: Label) => void;
  onMoveRefused?: (problem: LabelProblem, kind: LabelKind) => void;
}

export interface LabelDialogsProps {
  draft: LabelDraft | null;
  kind: LabelKind;
  draftProblem: string | null;
  isSaving: boolean;
  addedName: string | null;
  onChangeDraft: (changes: Partial<Pick<LabelDraft, 'name' | 'color'>>) => void;
  onSaveDraft: () => void;
  onSaveAndAddNext: () => void;
  onCloseDraft: () => void;
  isDeleteOpen: boolean;
  deleteDetail: string;
  deleteProblem: string | null;
  isDeleting: boolean;
  onConfirmDelete: () => void;
  onCloseDelete: () => void;
}

export interface LabelManage {
  problem: string | null;
  isSaving: boolean;
  dialogsProps: LabelDialogsProps;
  openNew: (kind: LabelKind) => void;
  openEdit: (label: Label) => void;
  openDelete: (label: Label) => void;
  create: (kind: LabelKind, name: string) => void;
  move: (kind: LabelKind, request: MoveLabelRequest) => void;
  refusedMoveCount: number;
}

export interface LabelChoiceInput {
  labels: Label[];
  manage: Pick<LabelManage, 'openEdit' | 'openDelete'>;
}

export interface LabelFolds {
  collapsedIds: string[];
  allSwitch: 'none' | 'collapse' | 'expand';
  toggle: (id: string) => void;
  open: (id: string) => void;
  switchAll: () => void;
}

export interface LabelDragInput {
  rows: LabelRow[];
  labels: Label[];
  rowHeight: number;
  onDrop: (id: string, spot: LabelSpot) => void;
}

export interface LabelMovesInput {
  labels: Label[];
  refusedMoveCount: number;
  toRows: (labels: Label[]) => LabelRow[];
  onMove: (request: MoveLabelRequest) => void;
  onRefused: (problem: LabelProblem) => void;
  onOpen: (id: string) => void;
}

export interface LabelDropContext extends Omit<
  LabelMovesInput,
  'labels' | 'refusedMoveCount' | 'toRows'
> {
  rows: LabelRow[];
  labels: Label[];
  onMoved: (labels: Label[]) => void;
}

export interface LabelsMoved {
  from: Label[];
  to: Label[];
  refusedMoveCount: number;
}

export interface LabelKeyMove {
  rows: number;
  levels: number;
}

export interface LabelMoves {
  rows: LabelRow[];
  labels: Label[];
  refusalCount: number;
  dropAt: (id: string, spot: LabelSpot) => void;
  moveByKeys: (id: string, move: LabelKeyMove) => void;
}

export interface LabelIconProps {
  kind: LabelKind;
  color: LabelColor | null;
  size?: number;
}

export interface LabelNameProps {
  label: Label;
  size?: number;
  isOneLine?: boolean;
  isStrong?: boolean;
  children?: ReactNode;
}

export interface LabelsScreenProps {
  kind: LabelKind;
}

export interface LabelsHeaderProps extends LabelsScreenProps {
  search: string | null;
  folds: LabelFolds;
  onSearch: (search: string | null) => void;
  onAdd: () => void;
}

export interface LabelsLinkProps extends LabelsScreenProps {
  index: number;
}

export interface LabelFoldAllProps {
  folds: LabelFolds;
}

export interface LabelColorPickerProps {
  color: LabelColor;
  isDisabled: boolean;
  onChoose: (color: LabelColor) => void;
}

export interface TaskLabelValues {
  categoryId: string | null;
  tagIds: string[];
}

export interface TaskLabelRowsProps extends TaskLabelValues {
  canEdit: boolean;
  onChange: (changes: Partial<TaskLabelValues>) => void;
}

export interface TagNamesProps {
  tags: Label[];
  size?: number;
  isStrong?: boolean;
}
