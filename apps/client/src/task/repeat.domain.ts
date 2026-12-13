import type { DayOfTheWeek } from '@run-my-day/core/day-and-time';
import type { DateShortcut, DueDraft, RepeatDraft } from '@run-my-day/core/task';
import type { ComponentType } from 'react';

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

export interface RepeatDaysProps {
  days: DayOfTheWeek[];
  canEdit: boolean;
  onChangeDays: (days: DayOfTheWeek[]) => void;
}

export type DuePickerKind = 'date' | 'time';

export interface DuePickerToggle {
  kind: DuePickerKind;
  openPicker: DuePickerKind | null;
  setOpenPicker: (openPicker: DuePickerKind | null) => void;
}

export interface DuePickerProps extends RepeatFieldsProps {
  due: DueDraft;
  userToday: UserToday;
  canSkipOccurrence: boolean;
  onChangeDue: (due: DueDraft) => void;
  onSkipOccurrence: () => void;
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

export interface DueTimeListProps {
  time: string;
  canEdit: boolean;
  onChooseTime: (time: string) => void;
}
