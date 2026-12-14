import type { DueDraft } from '../task/task.domain';

export type DueField = keyof DueDraft;

export interface DueDialogEffects {
  setDue(due: DueDraft): void;
  returnFocus(field: DueField): void;
}

interface DueDialogContext {
  field: DueField;
  draft: string;
  error: string | null;
  returningFocusTo: DueField | null;
}

export interface DialogDueInput {
  due: DueDraft;
  field: DueField;
  draft: string;
}

type DueDialogEvent =
  | { type: 'fieldFocused'; field: DueField; due: DueDraft }
  | { type: 'opened'; field: DueField; due: DueDraft }
  | { type: 'draftChanged'; draft: string }
  | { type: 'setPressed'; due: DueDraft }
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
  draft: '',
  error: null,
  returningFocusTo: null,
};
