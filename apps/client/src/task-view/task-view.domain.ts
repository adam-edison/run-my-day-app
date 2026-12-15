import type { TaskListItem } from '@run-my-day/core/task-screen';
import type {
  TaskViewCondition,
  TaskViewGroup,
  TaskViewOperator,
  TaskViewProperty,
} from '@run-my-day/core/task-view';
import type {
  TaskViewConditionChange,
  TaskViewFilterEdit,
  TaskViewFilterPlace,
} from '@run-my-day/core/task-view-builder';
import type { TaskViewChoice, TaskViewPickerPhase } from '@run-my-day/core/task-view-picker';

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

export interface TaskViewSheetProps extends TaskViewListProps {
  chosenName: string;
}

export interface TaskViewRowProps {
  name: string;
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
  groupIndex: number | null;
  tasks: TaskListItem[];
  onEdit: (edit: TaskViewFilterEdit) => void;
}

export interface FilterConditionRowProps {
  condition: TaskViewCondition;
  place: TaskViewFilterPlace;
  group: TaskViewGroup;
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
  groupIndex: number | null;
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
}

export interface ToggleChoicesProps {
  label: string;
  values: string[];
  choices: readonly FilterChoice<string>[];
  onChange: (values: string[]) => void;
}

export type FilterPropertyLabels = Record<TaskViewProperty, string>;

export type FilterOperatorLabels = Record<TaskViewOperator, string>;

export interface FilterTextInputProps {
  label: string;
  value: string;
  placeholder?: string;
  onChangeText: (text: string) => void;
}

export interface FilterToggleProps {
  count: number;
  isOpen: boolean;
  onToggle: () => void;
}

export interface FilterAddButtonProps {
  label: string;
  onPress: () => void;
}
