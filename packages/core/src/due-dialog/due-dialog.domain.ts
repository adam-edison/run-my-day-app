import type { DueDraft } from '../task/task.domain';

export type DueField = keyof DueDraft;

export interface DueDialogEffects {
  setDue(due: DueDraft): void;
  returnFocus(field: DueField): void;
}

export interface DueDialogContext {
  field: DueField;
  due: DueDraft;
  draft: string;
  error: string | null;
  returningFocusTo: DueField | null;
}

type DueDialogEvent =
  | { type: 'fieldFocused'; field: DueField; due: DueDraft }
  | { type: 'opened'; field: DueField; due: DueDraft }
  | { type: 'draftChanged'; draft: string }
  | { type: 'setPressed' }
  | { type: 'dismissed' };

export interface DueDialogMachineTypes {
  context: DueDialogContext;
  events: DueDialogEvent;
}

export interface DueDialogPieceInput {
  context: DueDialogContext;
  event: DueDialogEvent;
}

export const initialDueDialogContents: DueDialogContext = {
  field: 'date',
  due: { date: '', time: '' },
  draft: '',
  error: null,
  returningFocusTo: null,
};
