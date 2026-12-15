import type { DueCalendarSettings } from '@run-my-day/core/due-dialog';
import type { DueDraft, NewTaskDraft, NewTaskStatus, Repeat } from '@run-my-day/core/task';
import type { ReactNode } from 'react';
import type { GestureResponderEvent } from 'react-native';

import type { UnconfirmedSave } from './task.domain';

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
  onChangeDue: (due: DueDraft, repeat: Repeat | null) => void;
  onAddTask: () => void;
  onOpenDetails: () => void;
  closeLabel: string;
  onClose: () => void;
}

export interface QuickAddChipProps {
  label: string;
  leading: ReactNode;
  text?: string;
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

export interface DueChipProps {
  due: DueDraft;
  repeat: Repeat | null;
  canChoose: boolean;
  calendarSettings: DueCalendarSettings;
  onChangeDue: (due: DueDraft, repeat: Repeat | null) => void;
}
