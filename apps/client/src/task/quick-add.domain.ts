import type { DueCalendarSettings } from '@run-my-day/core/due-dialog';
import type {
  DueDraft,
  NewTaskDraft,
  NewTaskStatus,
  Repeat,
  TaskPriority,
} from '@run-my-day/core/task';
import type { PropsWithChildren, ReactNode } from 'react';
import type { GestureResponderEvent } from 'react-native';

export type AddFormFrameProps = PropsWithChildren<{
  label: string;
  fieldLabel: string;
  placeholder: string;
  addLabel: string;
  isShown: boolean;
  title: string;
  titleError?: string | null;
  isSaving?: boolean;
  footer?: ReactNode;
  onChangeTitle: (title: string) => void;
  onClear: () => void;
  onAdd: () => void;
  onAddAndOpen: () => void;
}>;

export interface QuickAddFormProps {
  isShown: boolean;
  draft: NewTaskDraft;
  titleError: string | null;
  dueError: string | null;
  saveError: string | null;
  isSaving: boolean;
  calendarSettings: DueCalendarSettings;
  onChangeTitle: (title: string) => void;
  onChangeStatus: (status: NewTaskStatus) => void;
  onChangePriority: (priority: TaskPriority) => void;
  onChangeDue: (due: DueDraft, repeat: Repeat | null) => void;
  onClear: () => void;
  onAdd: () => void;
  onAddAndOpen: () => void;
}

export interface QuickAddChipProps {
  label: string;
  leading: ReactNode;
  text: string;
  isChosen?: boolean;
  isMenuOpen?: boolean;
  canChoose: boolean;
  onPress: (event: GestureResponderEvent) => void;
}

export interface NewTaskStatusChipProps {
  status: NewTaskStatus;
  canChoose: boolean;
  onChangeStatus: (status: NewTaskStatus) => void;
}

export interface PriorityChipProps {
  priority: TaskPriority;
  canChoose: boolean;
  onChangePriority: (priority: TaskPriority) => void;
}

export interface DueChipsProps {
  due: DueDraft;
  repeat: Repeat | null;
  canChoose: boolean;
  calendarSettings: DueCalendarSettings;
  onChangeDue: (due: DueDraft, repeat: Repeat | null) => void;
}
