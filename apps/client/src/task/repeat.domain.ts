import type { DayOfTheWeek } from '@run-my-day/core/day-and-time';
import type { RepeatEndsDraft, RepeatPreset, RepeatPresetChoice } from '@run-my-day/core/task';

import type { Choice } from '../form/form.domain';

export interface RepeatControls {
  preset: RepeatPreset;
  choices: RepeatPresetChoice[];
  onChoosePreset: (preset: string) => void;
}

export interface RepeatFieldProps extends RepeatControls {
  canEdit: boolean;
}

interface RepeatEndCalendarControls {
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
  repeat: RepeatControls;
  canEdit: boolean;
}

export interface RepeatEndDateDialogProps extends RepeatEndCalendarControls {
  endDate: string;
  canEdit: boolean;
}

export interface RepeatEndCountDialogProps extends RepeatEndCountControls {
  canEdit: boolean;
}

export const repeatEndsChoices: Choice[] = [
  { value: 'never', label: 'Endless' },
  { value: 'onDate', label: 'End by a date' },
  { value: 'afterCount', label: 'End by a repeat count' },
];
