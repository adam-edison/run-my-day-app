import type { TaskListItem, TaskListPage, TaskListQuery } from '@run-my-day/core/task-screen';
import type {
  CreateTaskViewRequest,
  DeleteTaskViewRequest,
  ManualOrderRequest,
  RenameTaskViewRequest,
  TaskView,
  TaskViewLimit,
  TaskViewProperty,
  UpdateTaskViewRequest,
} from '@run-my-day/core/task-view';
import type {
  ShownTaskViewQuery,
  TaskViewChoice,
  TaskViewPickerActorRef,
  TaskViewPickerEvent,
  TaskViewPickerPhase,
  TaskViewPickerSnapshot,
} from '@run-my-day/core/task-view-picker';

import type { UndoControls } from '../form/editor.domain';
import type { LabelDialogsProps, LabelManage, LoadedLabels } from '../label/label.domain';
import type { FilterIdsProps, QueryCounts } from '../list-query/list-query.domain';
import type { PageListMove } from '../navigation/page-list-drag.domain';
import type { ServerConnectionInterface } from '../server-connection/server-connection.domain';

export const allTasksName = 'All tasks';

export interface TaskViewApiClientInput {
  serverConnection: ServerConnectionInterface;
}

export type TaskViewRejection = 'invalid' | 'notFound' | 'unauthorized' | 'forbidden';

export type TaskViewServerResult =
  { type: 'saved' } | { type: 'rejected'; rejection: TaskViewRejection };

type TaskViewSend<Request> = (
  request: Request,
  signal: AbortSignal
) => Promise<TaskViewServerResult>;

export interface TaskViewServerInterface {
  listTaskViews(signal: AbortSignal): Promise<TaskView[]>;
  createTaskView: TaskViewSend<CreateTaskViewRequest>;
  updateTaskView: TaskViewSend<UpdateTaskViewRequest>;
  renameTaskView: TaskViewSend<RenameTaskViewRequest>;
  deleteTaskView: TaskViewSend<DeleteTaskViewRequest>;
  saveManualOrder: TaskViewSend<ManualOrderRequest>;
  addToManualOrder: TaskViewSend<ManualOrderRequest>;
}

export interface LabelViewsProps {
  list: LoadedLabels;
  manage: Pick<LabelManage, 'move' | 'refusedMoveCount' | 'openEdit' | 'openDelete'>;
  problem: string | null;
  onRefused: (text: string) => void;
}

export interface FilterLabelValueProps extends FilterIdsProps<TaskViewProperty> {
  list: LoadedLabels;
}

export interface TaskViewListProps {
  labelViews: LabelViewsProps;
  phase: TaskViewPickerPhase;
  allTasksCount: number;
  builtInChoices: TaskViewChoice[];
  choices: TaskViewChoice[];
  chosenViewId: string | null;
  focusReturnViewId: string | null;
  find: string;
  onFind: (find: string) => void;
  onChoose: (id: string | null) => void;
  onRename: (id: string) => void;
  onDelete: (id: string) => void;
  onFocusReturned: () => void;
  onRetry: () => void;
}

export interface TaskViewTitleProps extends TaskViewListProps {
  chosenName: string;
  count: number;
}

export interface TaskViewRowProps {
  name: string;
  count: number;
  isChosen: boolean;
  onPress: () => void;
  isFocusReturned?: boolean;
  onRename?: () => void;
  onDelete?: () => void;
  onFocusReturned?: () => void;
}

export interface TaskViewRowMenuProps {
  name: string;
  isFocusReturned: boolean;
  onRename: () => void;
  onDelete: () => void;
  onFocusReturned: () => void;
}

export interface SaveViewProps {
  isEdited: boolean;
  isOpen: boolean;
  isSaving: boolean;
  name: string;
  nameProblem: string | null;
  problem: string | null;
  onOpen: () => void;
  onClose: () => void;
  onNameChange: (name: string) => void;
  onSave: () => void;
}

export interface ViewAutosaveProps {
  statusText: string | null;
  isResetShown: boolean;
  onReset: () => void;
}

export interface OrderQuestionProps {
  isOpen: boolean;
  onUseLastOrder: () => void;
  onUseScreenOrder: () => void;
  onCancel: () => void;
}

export type TaskViewListQuery = Omit<TaskListQuery, 'areDoneAndCanceledShown'>;

export interface TaskViewActor {
  snapshot: TaskViewPickerSnapshot;
  send: (event: TaskViewPickerEvent) => void;
  actorRef: TaskViewPickerActorRef;
}

export interface TaskViews extends TaskViewActor {
  labelList: LoadedLabels;
  refresh: () => void;
  viewAutosaveProps: ViewAutosaveProps;
  shownQuery: ShownTaskViewQuery;
}

export interface LoadedTaskList {
  page: TaskListPage | null;
  query: TaskListQuery;
}

export type TaskMoveHandler = (move: PageListMove<TaskListItem>) => void;

export interface SaveViewDialogProps {
  save: SaveViewProps;
}

export interface RenameViewProps {
  isOpen: boolean;
  isSaving: boolean;
  name: string;
  nameProblem: string | null;
  problem: string | null;
  onClose: () => void;
  onPressOutside: () => void;
  onNameChange: (name: string) => void;
  onSave: () => void;
  onDismiss: () => void;
}

export interface RenameViewDialogProps {
  rename: RenameViewProps;
}

export interface RoutinesWithView {
  viewId: string;
  names: string[];
}

export interface ViewLimitProps {
  limit: TaskViewLimit | null;
  isOffered: boolean;
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  onChange: (limit: TaskViewLimit | null) => void;
}

export interface TaskViewLimitFieldProps extends Pick<ViewLimitProps, 'onChange'> {
  limit: TaskViewLimit;
}

export interface DeleteViewProps {
  detail: string | undefined;
  isOpen: boolean;
  isDeleting: boolean;
  problem: string | null;
  onConfirm: () => void;
  onCancel: () => void;
  onDismiss: () => void;
}

export interface TaskListMenuProps extends QueryCounts {
  viewLimitProps: ViewLimitProps;
  areDoneAndCanceledShown: boolean | null;
  onShowDoneAndCanceled: (areShown: boolean) => void;
  onOpenPlan: (() => void) | null;
}

export interface TaskViewLineProps extends TaskListMenuProps {
  chosenName: string;
  count: number;
  viewListProps: TaskViewListProps;
  search: string;
  undoControls: UndoControls;
  onSearch: (text: string) => void;
}

export interface TaskViewQueryLineProps extends QueryCounts {
  isManual: boolean;
  viewLimitProps: ViewLimitProps;
  saveViewProps: SaveViewProps;
  viewAutosaveProps: ViewAutosaveProps;
}

export interface TaskViewDialogsProps {
  saveViewProps: SaveViewProps;
  renameViewProps: RenameViewProps;
  deleteViewProps: DeleteViewProps;
  labelDialogsProps: LabelDialogsProps;
}
