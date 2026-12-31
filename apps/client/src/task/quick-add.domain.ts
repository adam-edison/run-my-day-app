import type { DueCalendarSettings } from '@run-my-day/core/due-dialog';
import type {
  DueDraft,
  NewTaskDraft,
  NewTaskStatus,
  Repeat,
  TaskPriority,
} from '@run-my-day/core/task';
import type { ReactNode } from 'react';
import type { GestureResponderEvent } from 'react-native';

import type { TaskLabelValues } from '../label/label.domain';

export interface QuickAddFormProps {
  isShown: boolean;
  draft: NewTaskDraft;
  titleError: string | null;
  dueError: string | null;
  saveError: string | null;
  isSaving: boolean;
  addedName: string | null;
  calendarSettings: DueCalendarSettings;
  onChangeTitle: (title: string) => void;
  onChangeStatus: (status: NewTaskStatus) => void;
  onChangePriority: (priority: TaskPriority) => void;
  onChangeDue: (due: DueDraft, repeat: Repeat | null) => void;
  onChangeCategory: (categoryId: string | null) => void;
  onChangeTags: (tagIds: string[]) => void;
  onClear: () => void;
  onAdd: () => void;
  onAddNext: () => void;
  onAddAndOpen: () => void;
}

export interface QuickAddChipProps {
  label: string;
  leading?: ReactNode;
  text: string;
  spokenText?: string;
  contents?: ReactNode;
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

export interface LabelChipsProps extends TaskLabelValues {
  canChoose: boolean;
  onChangeCategory: (categoryId: string | null) => void;
  onChangeTags: (tagIds: string[]) => void;
}

export interface DueChipsProps {
  due: DueDraft;
  repeat: Repeat | null;
  canChoose: boolean;
  calendarSettings: DueCalendarSettings;
  onChangeDue: (due: DueDraft, repeat: Repeat | null) => void;
}
