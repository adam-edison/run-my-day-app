import type { DoneActorEvent } from 'xstate';

import type { DayAndTimeVersion, DayOfTheWeek } from '../day-and-time/day-and-time.domain';
import type {
  IfMissed,
  Repeat,
  RepeatEndsChoice,
  RepeatEndsDraft,
  RepeatPreset,
} from '../task/repeat.domain';
import type { DateShortcut } from '../task/due-picker.domain';
import type { MissedChoice, MissedDue } from '../task/missed-due.domain';
import type { CompletionMoment, Due, DueDraft } from '../task/task.domain';
import type { CustomRepeatDraft } from './custom-repeat.domain';

export interface DueDialogEffects {
  setDue(due: DueDraft, repeat: Repeat | null): void;
  returnFocus(): void;
}

interface DueDialogContext {
  today: string;
  openedDate: string;
  draft: string;
  error: string | null;
  timeDraft: string;
  timeZone: string | null;
  isOptional: boolean;
  timeError: string | null;
  clockStartTime: string;
  clockStartError: string | null;
  month: string;
  repeat: Repeat | null;
  preset: RepeatPreset | null;
  custom: CustomRepeatDraft | null;
  ifMissed: IfMissed;
  ends: RepeatEndsDraft | null;
  endsBeforePicker: RepeatEndsDraft | null;
  keptEndCount: string | null;
  endsError: string | null;
  countError: string | null;
  endMonth: string;
}

export interface DialogDueInput {
  openedDate: string;
  draft: string;
  timeDraft: string;
  timeZone: string | null;
  isOptional: boolean;
}

type DueDialogEvent =
  | { type: 'opened'; due: DueDraft; repeat: Repeat | null; today: string }
  | { type: 'dayStarted'; today: string }
  | { type: 'presetChosen'; preset: RepeatPreset }
  | { type: 'customChosen' }
  | { type: 'customLeft' }
  | { type: 'draftChanged'; draft: string }
  | { type: 'dateCleared' }
  | { type: 'timeChanged'; time: string }
  | { type: 'timeLeft' }
  | { type: 'timeZoneChosen'; timeZone: string | null }
  | { type: 'missedChosen'; choice: MissedChoice }
  | { type: 'clockOpened' }
  | { type: 'clockSet' }
  | { type: 'clockClosed' }
  | { type: 'shortcutChosen'; shortcut: DateShortcut; today: string }
  | { type: 'monthShifted'; change: number }
  | { type: 'thisMonthPressed'; today: string }
  | { type: 'hourChosen'; hour: number }
  | { type: 'minuteChosen'; minute: number }
  | { type: 'hourModeChosen' }
  | { type: 'minuteModeChosen' }
  | { type: 'endsChosen'; choice: RepeatEndsChoice; today: string }
  | { type: 'endCountChanged'; count: string }
  | { type: 'endCountSet' }
  | { type: 'endCountClosed' }
  | { type: 'endCountLeft' }
  | { type: 'endMonthShifted'; change: number }
  | { type: 'endThisMonthPressed'; today: string }
  | { type: 'endDatePressed'; date: string }
  | { type: 'endCalendarClosed' }
  | { type: 'setPressed'; repeat: Repeat | null }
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
  custom: CustomRepeatDraft | null;
}

export interface ShownEndsInput extends ShownPresetInput {
  ifMissed: IfMissed;
  ends: RepeatEndsDraft | null;
}

export type ShownMissedInput = ShownPresetInput & MissedDue;

export interface EndsIssueInput {
  repeat: Repeat | null;
  dueDate: string;
}

export interface LastTimeInput {
  repeat: Repeat | null;
  due: Due;
  moment: CompletionMoment;
}

export interface ShadedDialogDatesInput extends ShownEndsInput {
  month: string;
  firstDayOfWeek: DayOfTheWeek;
}

export interface DueDialogMachineTypes {
  context: DueDialogContext;
  events: DueDialogEvent;
  children: { customRepeat: 'customRepeat' };
}

export interface DueDialogPieceInput {
  context: DueDialogContext;
  event: DueDialogEvent;
}

export interface CustomDoneInput {
  context: DueDialogContext;
  event: DoneActorEvent<CustomRepeatDraft>;
}

export interface DueCalendarSettingsInput {
  dayAndTimeHistory: DayAndTimeVersion[];
  deviceTimeZone: string;
  now: string;
}

export interface DueCalendarSettings {
  moment: CompletionMoment;
  today: string;
  firstDayOfWeek: DayOfTheWeek;
}

export const automaticDueTimeZone = 'automatic';

export const lastTimeNote = 'This will be the last time this task comes due.';

export const unreadTimeNote = 'Enter a time, such as 17:00, 1700, 5 PM, or 5p.';

export const noDateNote = 'A repeating task needs a due date. Enter a date, or remove the repeat.';

export const initialDueDialogContents: DueDialogContext = {
  today: '',
  openedDate: '',
  draft: '',
  error: null,
  timeDraft: '',
  timeZone: null,
  isOptional: false,
  timeError: null,
  clockStartTime: '',
  clockStartError: null,
  month: '',
  repeat: null,
  preset: null,
  custom: null,
  ifMissed: 'oweAll',
  ends: null,
  endsBeforePicker: null,
  keptEndCount: null,
  endsError: null,
  countError: null,
  endMonth: '',
};
