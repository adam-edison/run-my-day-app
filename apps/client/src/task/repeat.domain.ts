import type { DayOfTheWeek } from '@run-my-day/core/day-and-time';
import type { DateShortcut, DialPoint, DueDraft, RepeatDraft } from '@run-my-day/core/task';
import type { ComponentRef, ComponentType, RefObject } from 'react';
import type { TextInput } from 'react-native';

import type { IconProps } from '../form/form.domain';

export interface UserToday {
  today: string;
  firstDayOfWeek: DayOfTheWeek;
}

export interface RepeatFieldsProps {
  repeat: RepeatDraft;
  dueDate: string;
  repeatError: string | null;
  canEdit: boolean;
  onChangeRepeat: (repeat: RepeatDraft) => void;
}

export interface RepeatCustomFieldsProps extends RepeatFieldsProps {
  firstDayOfWeek: DayOfTheWeek;
  focusDate: string;
  today: string;
}

export type RepeatEndsFieldsProps = Omit<RepeatFieldsProps, 'dueDate' | 'repeatError'>;

export interface RepeatEndsChoiceProps extends RepeatEndsFieldsProps {
  isLabelShown: boolean;
}

export interface RepeatEndDateDialogProps {
  endDate: string;
  canEdit: boolean;
  onChooseDate: (endDate: string) => void;
  onClose: () => void;
}

export interface RepeatDaysProps {
  days: DayOfTheWeek[];
  canEdit: boolean;
  onChangeDays: (days: DayOfTheWeek[]) => void;
}

export type DuePickerKind = 'date' | 'time';

export type DueFieldRefs = Record<DuePickerKind, RefObject<ComponentRef<typeof TextInput> | null>>;

export interface DueDialogState {
  openPicker: DuePickerKind | null;
  isOpenedByFocus: boolean;
  openOnFocus: (kind: DuePickerKind) => void;
  openOnPress: (kind: DuePickerKind) => void;
  close: () => void;
}

export interface RepeatPresetFieldsProps extends RepeatFieldsProps {
  onEditCustom: () => void;
}

export interface RepeatCustomPageProps extends RepeatCustomFieldsProps {
  onBack: () => void;
}

export interface DuePickerProps extends RepeatFieldsProps {
  due: DueDraft;
  userToday: UserToday;
  canSkipOccurrence: boolean;
  onChangeDue: (due: DueDraft) => void;
  onSkipOccurrence: () => void;
  onEditCustom: () => void;
}

export interface DueShortcutChoice {
  shortcut: DateShortcut;
  label: string;
  icon: ComponentType<IconProps>;
}

export interface DueShortcutsProps {
  canEdit: boolean;
  canSkip: boolean;
  isRepeating: boolean;
  onChooseShortcut: (shortcut: DateShortcut) => void;
  onSkipOccurrence: () => void;
}

export interface DueCalendarProps {
  label: string;
  focusDate: string;
  today: string;
  chosenDates: string[];
  shadedDates: string[];
  firstDayOfWeek: DayOfTheWeek;
  canEdit: boolean;
  onPressDate: (date: string) => void;
}

export interface CalendarDayProps {
  date: string;
  isInMonth: boolean;
  isChosen: boolean;
  isShaded: boolean;
  canEdit: boolean;
  onPressDate: (date: string) => void;
}

export interface CalendarHeaderProps {
  month: string;
  onChangeMonth: (month: string) => void;
  onShowThisMonth: () => void;
}

export const dialRadius = { outer: 108, inner: 72 };

export type DueClockMode = 'hour' | 'minute';

export interface DueClockProps {
  time: string;
  canEdit: boolean;
  onChangeTime: (time: string) => void;
}

interface DialChoice {
  value: number;
  label: string;
  point: DialPoint;
}

export interface ClockView {
  hasTime: boolean;
  hour: number;
  minute: number;
  time: string;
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

export interface ClockDragInput {
  canEdit: boolean;
  onPressValue: (value: number) => void;
  onDragMinute?: (minute: number) => void;
}

export interface DueClockHeaderProps {
  view: ClockView;
  mode: DueClockMode;
  onChangeMode: (mode: DueClockMode) => void;
}
