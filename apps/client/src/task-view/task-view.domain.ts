import type { TaskListItem } from '@run-my-day/core/task-screen';
import type {
  CreateTaskViewRequest,
  DeleteTaskViewRequest,
  ManualOrderRequest,
  RenameTaskViewRequest,
  TaskView,
  TaskViewProperty,
  TaskViewSort,
  UpdateTaskViewRequest,
} from '@run-my-day/core/task-view';
import type {
  PickedTasksInput,
  TaskViewChoice,
  TaskViewPickerPhase,
} from '@run-my-day/core/task-view-picker';

import type { ComponentType } from 'react';

import type { IconProps } from '../form/form.domain';
import type {
  FilterBuilderProps,
  FilterIdsProps,
  SortListProps,
} from '../list-query/list-query.domain';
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

export interface TaskViewListProps {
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

export interface FilterTaskValueProps extends FilterIdsProps<TaskViewProperty> {
  tasks: TaskListItem[];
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

export interface ManualOrderInput {
  picked: PickedTasksInput<TaskListItem>;
  allTasks: TaskListItem[];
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

export interface DeleteViewProps {
  isOpen: boolean;
  isDeleting: boolean;
  problem: string | null;
  onConfirm: () => void;
  onCancel: () => void;
  onDismiss: () => void;
}

export type TaskQuerySheet = 'filter' | 'sort';

export interface TaskListMenuProps {
  conditionCount: number;
  sortCount: number;
  areDoneAndCanceledShown: boolean | null;
  onShowDoneAndCanceled: (areShown: boolean) => void;
  onOpenSheet: (sheet: TaskQuerySheet) => void;
}

export interface TaskViewLineProps extends TaskListMenuProps {
  chosenName: string;
  count: number;
  viewListProps: TaskViewListProps;
  search: string;
  onSearch: (text: string) => void;
}

export interface MenuIconProps {
  icon: ComponentType<IconProps>;
}

export interface MenuCountProps {
  count: number;
}

export interface TaskViewQueryLineProps {
  conditionCount: number;
  sortCount: number;
  isManual: boolean;
  saveViewProps: SaveViewProps;
  viewAutosaveProps: ViewAutosaveProps;
  onOpenSheet: (sheet: TaskQuerySheet) => void;
}

export interface TaskQuerySheetsProps {
  openSheet: TaskQuerySheet | null;
  filterBuilderProps: FilterBuilderProps<TaskViewProperty>;
  sortListProps: SortListProps<TaskViewSort['property']>;
  orderQuestionProps: OrderQuestionProps;
  onClose: () => void;
}

export interface TaskViewDialogsProps {
  saveViewProps: SaveViewProps;
  renameViewProps: RenameViewProps;
  deleteViewProps: DeleteViewProps;
}
