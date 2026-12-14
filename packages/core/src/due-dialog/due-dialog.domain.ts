import type { DayAndTimeVersion, DayOfTheWeek } from '../day-and-time/day-and-time.domain';
import type { DateShortcut, DueDraft } from '../task/task.domain';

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
  month: string;
}

export interface DialogDueInput {
  due: DueDraft;
  field: DueField;
  draft: string;
}

type DueDialogEvent =
  | { type: 'fieldFocused'; field: DueField; due: DueDraft; today: string }
  | { type: 'opened'; field: DueField; due: DueDraft; today: string }
  | { type: 'draftChanged'; draft: string }
  | { type: 'shortcutChosen'; shortcut: DateShortcut; today: string }
  | { type: 'monthShifted'; change: number }
  | { type: 'thisMonthPressed'; today: string }
  | { type: 'hourChosen'; hour: number }
  | { type: 'minuteChosen'; minute: number }
  | { type: 'hourModeChosen' }
  | { type: 'minuteModeChosen' }
  | { type: 'setPressed'; due: DueDraft }
  | { type: 'dismissed' };

export type ClockMode = 'hour' | 'minute';

export interface TimeParts {
  hour: number;
  minute: number;
}

export interface ClockView extends TimeParts {
  hasTime: boolean;
  hourText: string;
  minuteText: string;
}

export interface DialPoint {
  x: number;
  y: number;
}

export interface DialRadii {
  outer: number;
  inner: number;
}

export interface DialPointInput {
  index: number;
  count: number;
  radius: number;
}

export interface DueDialogMachineTypes {
  context: DueDialogContext;
  events: DueDialogEvent;
}

export interface DueDialogPieceInput {
  context: DueDialogContext;
  event: DueDialogEvent;
}

export interface DueCalendarSettingsInput {
  dayAndTimeHistory: DayAndTimeVersion[];
  deviceTimeZone: string;
  now: string;
}

export interface DueCalendarSettings {
  today: string;
  firstDayOfWeek: DayOfTheWeek;
}

export const initialDueDialogContents: DueDialogContext = {
  field: 'date',
  draft: '',
  error: null,
  returningFocusTo: null,
  month: '',
};
