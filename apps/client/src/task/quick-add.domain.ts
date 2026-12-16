import type { NewTaskDraft } from '@run-my-day/core/task';
import type { ReactNode } from 'react';
import type { GestureResponderEvent } from 'react-native';

import type { UnconfirmedSave } from '../form/form.domain';

export interface QuickAddFormProps {
  draft: NewTaskDraft;
  titleError: string | null;
  dueError: string | null;
  saveError: string | null;
  canAddTask: boolean;
  isSaving: boolean;
  unconfirmedSave: UnconfirmedSave | null;
  autoFocus?: boolean;
  onChangeTitle: (title: string) => void;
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
