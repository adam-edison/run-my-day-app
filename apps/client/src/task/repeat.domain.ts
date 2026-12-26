import type { DayOfTheWeek } from '@run-my-day/core/day-and-time';
import type { CustomRepeatDraft } from '@run-my-day/core/due-dialog';
import type {
  IfMissed,
  RepeatEndsDraft,
  RepeatPreset,
  RepeatPresetChoice,
} from '@run-my-day/core/task';
import type { ComponentRef, RefObject } from 'react';
import type { View } from 'react-native';

import type { Choice } from '../form/form.domain';

export interface RepeatControls {
  preset: RepeatPreset;
  choices: RepeatPresetChoice[];
  valueText: string;
  onChoosePreset: (preset: string) => void;
}

interface CustomRepeatCalendarControls {
  today: string;
  month: string;
  firstDate: string;
  firstDayOfWeek: DayOfTheWeek;
  onShiftMonth: (change: number) => void;
  onShowThisMonth: () => void;
  onPressDate: (date: string) => void;
}

export interface CustomRepeatControls {
  draft: CustomRepeatDraft;
  error: string | null;
  summary: string;
  days: DayOfTheWeek[];
  monthlyOnChoices: Choice[];
  calendar: CustomRepeatCalendarControls;
  onChooseType: (type: string) => void;
  onChangeInterval: (interval: string) => void;
  onChooseUnit: (unit: string) => void;
  onToggleSkipWeekends: () => void;
  onToggleDay: (day: DayOfTheWeek) => void;
  onChooseMonthlyOn: (monthlyOn: string) => void;
  onSet: () => void;
  onBack: () => void;
}

export interface CustomRepeatPageProps extends CustomRepeatControls {
  canEdit: boolean;
}

interface RepeatEndCalendarControls {
  today: string;
  isOpen: boolean;
  hint: string;
  firstDate: string;
  month: string;
  firstDayOfWeek: DayOfTheWeek;
  onShiftMonth: (change: number) => void;
  onShowThisMonth: () => void;
  onPressDate: (date: string) => void;
  onClose: () => void;
}

interface RepeatEndCountControls {
  isOpen: boolean;
  draft: string;
  error: string | null;
  onChange: (count: string) => void;
  onSet: () => void;
  onClose: () => void;
  onPressOutside: () => void;
}

export interface RepeatEndsControls {
  ends: RepeatEndsDraft;
  boxText: string;
  error: string | null;
  note: string | null;
  calendar: RepeatEndCalendarControls;
  count: RepeatEndCountControls;
  onChooseEnds: (choice: string) => void;
}

export interface RepeatEndsFieldProps extends RepeatEndsControls {
  buttonRef: RefObject<ComponentRef<typeof View> | null>;
  canEdit: boolean;
}

export interface RepeatEndDateDialogProps extends RepeatEndCalendarControls {
  endDate: string;
  canEdit: boolean;
}

export type RepeatEndCountDialogProps = RepeatEndCountControls;

export interface IfMissedControls {
  ifMissed: IfMissed;
  onChooseIfMissed: (ifMissed: string) => void;
}

export const ifMissedChoices: Choice[] = [
  { value: 'oweAll', label: 'Owe all' },
  { value: 'stayOverdue', label: 'Stay overdue' },
];

export const ifMissedExplanations: Record<IfMissed, string> = {
  oweAll: 'every missed date stays owed',
  stayOverdue: 'missed dates are not owed',
};

export const repeatEndsChoices: Choice[] = [
  { value: 'never', label: 'Endless' },
  { value: 'onDate', label: 'End by a date' },
  { value: 'afterCount', label: 'End by a repeat count' },
];

export const repeatTypeChoices: Choice[] = [
  { value: 'dueDates', label: 'By due dates' },
  { value: 'completionDate', label: 'By completion date' },
  { value: 'specificDates', label: 'By specific dates' },
];

export const repeatUnitChoices: Choice[] = [
  { value: 'days', label: 'Day' },
  { value: 'weeks', label: 'Week' },
  { value: 'months', label: 'Month' },
  { value: 'years', label: 'Year' },
];

export const repeatUnitsChoices: Choice[] = [
  { value: 'days', label: 'Days' },
  { value: 'weeks', label: 'Weeks' },
  { value: 'months', label: 'Months' },
  { value: 'years', label: 'Years' },
];

export const skipWeekendsHint = 'Saturday and Sunday dates are dropped, and counting goes on.';

export const monthDayHint = 'A month without this day, such as the 31st in April, is skipped.';

export const specificDatesHint = 'Press each date the task is due on.';

export function toChoiceLabel(choices: Choice[], value: string): string {
  return choices.find(choice => choice.value === value)?.label ?? '';
}
