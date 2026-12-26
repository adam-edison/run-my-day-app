import type { DoneActorEvent } from 'xstate';

import type { DayAndTimeVersion, DayOfTheWeek } from '../day-and-time/day-and-time.domain';
import type {
  IfMissed,
  Repeat,
  RepeatEndsChoice,
  RepeatEndsDraft,
  RepeatPreset,
  RuleRepeat,
} from '../task/repeat.domain';
import type { DateShortcut } from '../task/due-picker.domain';
import type { DueDraft } from '../task/task.domain';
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
  | { type: 'optionalSwitched'; isOptional: boolean }
  | { type: 'ifMissedChosen'; ifMissed: IfMissed }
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
  | {
      type: 'setPressed';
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
  custom: CustomRepeatDraft | null;
}

export interface ShownEndsInput extends ShownPresetInput {
  ifMissed: IfMissed;
  ends: RepeatEndsDraft | null;
}

export interface IfMissedShownInput extends ShownEndsInput {
  isOptional: boolean;
}

export interface EndsIssueInput extends DueCalendarSettings {
  repeat: Repeat | null;
  dueDate: string;
}

export type RuleEndsIssueInput = Omit<EndsIssueInput, 'repeat'> & { repeat: RuleRepeat };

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
  today: string;
  firstDayOfWeek: DayOfTheWeek;
}

export const lastTimeNote = 'This will be the last time this task comes due.';

export const noDateNote = 'A repeating task needs a due date. Enter a date, or remove the repeat.';

export const initialDueDialogContents: DueDialogContext = {
  today: '',
  openedDate: '',
  draft: '',
  error: null,
  timeDraft: '',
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
