import type { DayAndTimeVersion, DayOfTheWeek } from '../day-and-time/day-and-time.domain';
import type {
  Repeat,
  RepeatEndsChoice,
  RepeatEndsDraft,
  RepeatPreset,
  RuleRepeat,
} from '../task/repeat.domain';
import type { DateShortcut, DueDraft } from '../task/task.domain';

export type DueField = keyof DueDraft;

export interface DueDialogEffects {
  setDue(due: DueDraft, repeat: Repeat | null): void;
  returnFocus(field: DueField): void;
}

interface DueDialogContext {
  field: DueField;
  draft: string;
  error: string | null;
  returningFocusTo: DueField | null;
  month: string;
  repeat: Repeat | null;
  preset: RepeatPreset | null;
  ends: RepeatEndsDraft | null;
  endsError: string | null;
  endMonth: string;
}

export interface DialogDueInput {
  due: DueDraft;
  field: DueField;
  draft: string;
}

type DueDialogEvent =
  | { type: 'fieldFocused'; field: DueField; due: DueDraft; repeat: Repeat | null; today: string }
  | { type: 'opened'; field: DueField; due: DueDraft; repeat: Repeat | null; today: string }
  | { type: 'presetChosen'; preset: RepeatPreset }
  | { type: 'draftChanged'; draft: string }
  | { type: 'shortcutChosen'; shortcut: DateShortcut; today: string }
  | { type: 'monthShifted'; change: number }
  | { type: 'thisMonthPressed'; today: string }
  | { type: 'hourChosen'; hour: number }
  | { type: 'minuteChosen'; minute: number }
  | { type: 'hourModeChosen' }
  | { type: 'minuteModeChosen' }
  | { type: 'endsChosen'; choice: RepeatEndsChoice }
  | { type: 'endDateChanged'; date: string }
  | { type: 'endCountChanged'; count: string }
  | { type: 'endCalendarOpened'; today: string }
  | { type: 'endMonthShifted'; change: number }
  | { type: 'endThisMonthPressed'; today: string }
  | { type: 'endDatePressed'; date: string }
  | { type: 'endCalendarClosed' }
  | {
      type: 'setPressed';
      due: DueDraft;
      repeat: Repeat | null;
      today: string;
      firstDayOfWeek: DayOfTheWeek;
    }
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

export interface ShownPresetInput {
  draft: string;
  repeat: Repeat | null;
  preset: RepeatPreset | null;
}

export interface ShownEndsInput extends ShownPresetInput {
  ends: RepeatEndsDraft | null;
}

export interface EndsIssueInput extends DueCalendarSettings {
  repeat: Repeat | null;
  dueDate: string;
}

export type RuleEndsIssueInput = Omit<EndsIssueInput, 'repeat'> & { repeat: RuleRepeat };

export interface ShadedDialogDatesInput extends ShownEndsInput {
  field: DueField;
  month: string;
  firstDayOfWeek: DayOfTheWeek;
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

export const lastTimeNote = 'This will be the last time this task comes due.';

export const initialDueDialogContents: DueDialogContext = {
  field: 'date',
  draft: '',
  error: null,
  returningFocusTo: null,
  month: '',
  repeat: null,
  preset: null,
  ends: null,
  endsError: null,
  endMonth: '',
};
