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

import type { UnconfirmedSave } from './task.domain';

export const QUICK_ADD_COMPACT_WIDTH = 440;

export interface QuickAddFormProps {
  draft: NewTaskDraft;
  titleError: string | null;
  dueError: string | null;
  saveError: string | null;
  canAddTask: boolean;
  isSaving: boolean;
  unconfirmedSave: UnconfirmedSave | null;
  calendarSettings: DueCalendarSettings;
  autoFocus?: boolean;
  onChangeTitle: (title: string) => void;
  onChangeStatus: (status: NewTaskStatus) => void;
  onChangePriority: (priority: TaskPriority) => void;
  onChangeDue: (due: DueDraft, repeat: Repeat | null) => void;
  onAddTask: () => void;
  closeLabel: string;
  onClose: () => void;
}

export interface QuickAddChipProps {
  label: string;
  leading: ReactNode;
  text?: string;
  isChosen?: boolean;
  isMenuOpen?: boolean;
  isExpanded?: boolean;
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
