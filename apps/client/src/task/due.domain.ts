import type { DueField } from '@run-my-day/core/due-dialog';
import type { DueDraft } from '@run-my-day/core/task';
import type { SaveTiming } from '@run-my-day/core/task-editor';
import type { ComponentRef, RefObject } from 'react';
import type { TextInput } from 'react-native';

export interface DueFieldsProps {
  due: DueDraft;
  dueDateError: string | null;
  dueTimeError: string | null;
  canEdit: boolean;
  onChangeDue: (due: DueDraft, timing: SaveTiming) => void;
}

interface DueFieldTexts {
  label: string;
  placeholder: string;
  dialogTitle: string;
  dialogFieldLabel: string;
  setTitle: string;
  openLabel: string;
  clearLabel: string;
}

export const dueFieldTexts: Record<DueField, DueFieldTexts> = {
  date: {
    label: 'Due date',
    placeholder: 'YYYY-MM-DD',
    dialogTitle: 'Choose the due date',
    dialogFieldLabel: 'Date',
    setTitle: 'Set date',
    openLabel: 'Open the due date dialog',
    clearLabel: 'Clear the due date',
  },
  time: {
    label: 'Due time',
    placeholder: 'HH:MM',
    dialogTitle: 'Choose the due time',
    dialogFieldLabel: 'Time',
    setTitle: 'Set time',
    openLabel: 'Open the due time dialog',
    clearLabel: 'Clear the due time',
  },
};

type DueFieldRef = RefObject<ComponentRef<typeof TextInput> | null>;

export type DueFieldRefs = Record<DueField, DueFieldRef>;

export interface FocusRequest {
  field: DueField;
}

export interface DueDialogInput {
  due: DueDraft;
  onChangeDue: (due: DueDraft, timing: SaveTiming) => void;
}

export interface DueDialogProps {
  field: DueField;
  draft: string;
  error: string | null;
  canEdit: boolean;
  onChangeDraft: (draft: string) => void;
  onSet: () => void;
  onDismiss: () => void;
}

export interface DueFieldInputProps {
  field: DueField;
  fieldRef: DueFieldRef;
  value: string;
  errorMessage: string | null;
  canEdit: boolean;
  onChangeText: (value: string) => void;
  onFocus: () => void;
  onOpen: () => void;
  onClear: () => void;
}
