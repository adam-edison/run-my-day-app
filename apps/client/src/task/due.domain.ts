import type { DayOfTheWeek } from '@run-my-day/core/day-and-time';
import type {
  ClockMode,
  ClockView,
  DialPoint,
  DialRadii,
  DueCalendarSettings,
  DueField,
} from '@run-my-day/core/due-dialog';
import type {
  DateShortcut,
  DueDraft,
  Repeat,
  RepeatEndsDraft,
  RepeatPreset,
  RepeatPresetChoice,
} from '@run-my-day/core/task';
import type { SaveTiming } from '@run-my-day/core/task-editor';
import type { ComponentRef, ComponentType, RefObject } from 'react';
import type { TextInput } from 'react-native';

import type { Choice, IconProps } from '../form/form.domain';

type DueChange = (due: DueDraft, timing: SaveTiming, repeat?: Repeat | null) => void;

export interface DueFieldsProps {
  due: DueDraft;
  repeat: Repeat | null;
  dueDateError: string | null;
  dueTimeError: string | null;
  canEdit: boolean;
  calendarSettings: DueCalendarSettings;
  onChangeDue: DueChange;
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
  repeat: Repeat | null;
  calendarSettings: DueCalendarSettings;
  onChangeDue: DueChange;
}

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
  month: string;
  firstDayOfWeek: DayOfTheWeek;
  onOpen: () => void;
  onShiftMonth: (change: number) => void;
  onShowThisMonth: () => void;
  onPressDate: (date: string) => void;
  onClose: () => void;
}

export interface RepeatEndsControls {
  ends: RepeatEndsDraft;
  error: string | null;
  calendar: RepeatEndCalendarControls;
  onChooseEnds: (choice: string) => void;
  onChangeDate: (date: string) => void;
  onChangeCount: (count: string) => void;
}

export interface RepeatEndsFieldProps extends RepeatEndsControls {
  canEdit: boolean;
}

export interface RepeatEndDateDialogProps extends RepeatEndCalendarControls {
  endDate: string;
  canEdit: boolean;
}

export const repeatEndsChoices: Choice[] = [
  { value: 'never', label: 'Endless' },
  { value: 'onDate', label: 'End by a date' },
  { value: 'afterCount', label: 'End by a repeat count' },
];

export interface DueDialogProps {
  field: DueField;
  draft: string;
  error: string | null;
  clockMode: ClockMode;
  canEdit: boolean;
  calendar: DueCalendarControls;
  repeat: RepeatControls;
  repeatEnds: RepeatEndsControls | null;
  onChangeDraft: (draft: string) => void;
  onChooseHour: (hour: number) => void;
  onChooseMinute: (minute: number) => void;
  onChooseClockMode: (mode: ClockMode) => void;
  onSet: () => void;
  onDismiss: () => void;
}

export interface DueCalendarControls {
  month: string;
  shadedDates: string[];
  firstDayOfWeek: DayOfTheWeek;
  onChooseShortcut: (shortcut: DateShortcut) => void;
  onShiftMonth: (change: number) => void;
  onShowThisMonth: () => void;
}

export interface DueDatePickerProps extends DueCalendarControls {
  draft: string;
  canEdit: boolean;
  onPressDate: (date: string) => void;
}

export type DueCalendarProps = Omit<DueDatePickerProps, 'onChooseShortcut'>;

export interface CalendarHeaderProps {
  month: string;
  onShiftMonth: (change: number) => void;
  onShowThisMonth: () => void;
}

export interface CalendarDayProps {
  date: string;
  isInMonth: boolean;
  isChosen: boolean;
  isShaded: boolean;
  canEdit: boolean;
  onPressDate: (date: string) => void;
}

export interface DueShortcutsProps {
  canEdit: boolean;
  onChooseShortcut: (shortcut: DateShortcut) => void;
}

export interface DueShortcutChoice {
  shortcut: DateShortcut;
  label: string;
  icon: ComponentType<IconProps>;
}

export const dialRadius: DialRadii = { outer: 108, inner: 72 };

export interface DueClockProps {
  time: string;
  mode: ClockMode;
  canEdit: boolean;
  onChooseHour: (hour: number) => void;
  onChooseMinute: (minute: number) => void;
  onChooseMode: (mode: ClockMode) => void;
}

interface DialChoice {
  value: number;
  label: string;
  point: DialPoint;
}

export interface DueClockFaceProps {
  label: string;
  choices: DialChoice[];
  chosenValue: number | null;
  handPoint: DialPoint | null;
  canEdit: boolean;
  onPressValue: (value: number) => void;
  onDragMinute?: (minute: number) => void;
}

export interface DueClockHeaderProps {
  view: ClockView;
  mode: ClockMode;
  onChangeMode: (mode: ClockMode) => void;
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
