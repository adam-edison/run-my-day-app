import type { ComponentType, ReactNode } from 'react';
import type { TaskListItem } from '@run-my-day/core/task-screen';
import type { TaskViewCondition, TaskViewGroup, TaskViewSort } from '@run-my-day/core/task-view';
import type {
  TaskViewConditionChange,
  TaskViewFilterEdit,
  TaskViewFilterPlace,
  TaskViewSortEdit,
} from '@run-my-day/core/task-view-builder';
import type { TaskViewChoice, TaskViewPickerPhase } from '@run-my-day/core/task-view-picker';

import type { IconProps } from '../form/form.domain';
import type { InboxChoiceProps } from '../inbox-review/inbox-review.domain';
import type { ServerConnectionInterface } from '../server-connection/server-connection.domain';

export const allTasksName = 'All tasks';

export interface TaskViewApiClientInput {
  serverConnection: ServerConnectionInterface;
}

export interface TaskViewListProps {
  phase: TaskViewPickerPhase;
  allTasksCount: number;
  choices: TaskViewChoice[];
  chosenViewId: string | null;
  find: string;
  onFind: (find: string) => void;
  onChoose: (id: string | null) => void;
  onRetry: () => void;
}

export interface TaskViewPanelProps extends TaskViewListProps, InboxChoiceProps {}

export interface TaskViewTitleProps extends TaskViewPanelProps {
  chosenName: string;
}

export interface TaskViewRowProps {
  name: string;
  icon?: ComponentType<IconProps>;
  count: number;
  isChosen: boolean;
  onPress: () => void;
}

export interface FilterBuilderProps {
  filter: TaskViewGroup;
  tasks: TaskListItem[];
  matchCount: number;
  taskCount: number;
  onEdit: (edit: TaskViewFilterEdit) => void;
}

export interface FilterGroupProps {
  group: TaskViewGroup;
  groupPath: number[];
  tasks: TaskListItem[];
  onEdit: (edit: TaskViewFilterEdit) => void;
}

export interface FilterConditionRowProps {
  condition: TaskViewCondition;
  place: TaskViewFilterPlace;
  tasks: TaskListItem[];
  onEdit: (edit: TaskViewFilterEdit) => void;
}

export interface FilterValueFieldProps {
  condition: TaskViewCondition;
  tasks: TaskListItem[];
  onChange: (change: TaskViewConditionChange) => void;
}

export interface FilterConnectorProps {
  index: number;
  group: TaskViewGroup;
  groupPath: number[];
  onEdit: (edit: TaskViewFilterEdit) => void;
}

export interface ChoiceMenuButtonProps<Value extends string> {
  label: string;
  value: Value;
  choices: readonly FilterChoice<Value>[];
  onChoose: (value: Value) => void;
}

export interface FilterChoice<Value extends string> {
  value: Value;
  label: string;
  spokenLabel?: string;
}

export interface ToggleChoicesProps {
  label: string;
  values: string[];
  choices: readonly FilterChoice<string>[];
  onChange: (values: string[]) => void;
}

export interface FilterTextInputProps {
  label: string;
  value: string;
  placeholder?: string;
  onChangeText: (text: string) => void;
}

export interface PanelToggleProps {
  label: string;
  accessibleLabel: string;
  icon: ReactNode;
  count: number;
  isOpen: boolean;
  onToggle: () => void;
}

export interface FilterAddButtonProps {
  label: string;
  onPress: () => void;
}

export interface RemoveButtonProps {
  label: string;
  onPress: () => void;
}

export interface SortListProps {
  sorts: TaskViewSort[];
  onEdit: (edit: TaskViewSortEdit) => void;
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

export interface SaveViewDialogProps {
  save: SaveViewProps;
}

export interface TaskViewToolsProps {
  search: string;
  onSearch: (text: string) => void;
  conditionCount: number;
  filterBuilderProps: FilterBuilderProps;
  sortListProps: SortListProps;
  saveViewProps: SaveViewProps;
  viewAutosaveProps: ViewAutosaveProps;
}
