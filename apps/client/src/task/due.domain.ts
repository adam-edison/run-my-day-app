import type { DayOfTheWeek } from '@run-my-day/core/day-and-time';
import type {
  ClockMode,
  ClockView,
  DialPoint,
  DialRadii,
  DueCalendarSettings,
} from '@run-my-day/core/due-dialog';
import type { DateShortcut, DueDraft, Repeat } from '@run-my-day/core/task';
import type { SaveTiming, TaskEditorDetails } from '@run-my-day/core/task-editor';
import type { ComponentRef, ComponentType, RefObject } from 'react';
import type { TextInput, View } from 'react-native';

import type { IconProps } from '../form/form.domain';
import type { DetailRowProps } from '../layout/detail-row.domain';
import type {
  CustomRepeatControls,
  IfMissedControls,
  RepeatControls,
  RepeatEndsControls,
} from './repeat.domain';

type DueChange = (due: DueDraft, timing: SaveTiming, repeat?: Repeat | null) => void;

export interface DueFieldsProps {
  due: DueDraft;
  details: TaskEditorDetails;
  isCompleted: boolean;
  isSlidingIn: boolean;
  repeat: Repeat | null;
  dueError: string | null;
  canEdit: boolean;
  calendarSettings: DueCalendarSettings;
  onChangeDue: DueChange;
}

type OpenRowProps = Required<Pick<DetailRowProps, 'arrow' | 'canPress' | 'onPress'>> &
  Pick<DetailRowProps, 'ref'>;

export interface DueRowProps extends Pick<TaskEditorDetails, 'dueText' | 'isOverdue'> {
  openProps: OpenRowProps;
  isOptional: boolean;
  isCompleted: boolean;
  isSlidingIn: boolean;
  errorMessage: string | null;
  onClear: () => void;
}

export interface RepeatRowsProps extends Pick<
  TaskEditorDetails,
  'repeatText' | 'repeatEndText' | 'lastDoneText' | 'postponedText'
> {
  repeatProps: OpenRowProps;
  endsProps: OpenRowProps;
}

export interface DetailIconProps {
  icon: ComponentType<IconProps>;
}

export type DueFieldRef = RefObject<ComponentRef<typeof View> | null>;

export type DueDialogPart = 'date' | 'repeat' | 'ends';

export interface DueDialogOpener {
  focusedPart: DueDialogPart;
  setOpenedPart: (part: DueDialogPart) => void;
  dialog: { fieldRef: DueFieldRef; open: () => void };
  canEdit: boolean;
}

export interface DueDialogInput {
  due: DueDraft;
  repeat: Repeat | null;
  calendarSettings: DueCalendarSettings;
  onChangeDue: DueChange;
}

export interface DueTimeControls {
  draft: string;
  error: string | null;
  isClockOpen: boolean;
  clockMode: ClockMode;
  onChange: (time: string) => void;
  onOpenClock: () => void;
  onChooseHour: (hour: number) => void;
  onChooseMinute: (minute: number) => void;
  onChooseClockMode: (mode: ClockMode) => void;
  onSetClock: () => void;
  onCloseClock: () => void;
}

export interface DueTimeFieldProps extends DueTimeControls {
  canEdit: boolean;
  onSet: () => void;
}

export interface DueOptionalControls {
  isOptional: boolean;
  onChangeOptional: (isOptional: boolean) => void;
}

export type DueDialogControls = Omit<DueDialogProps, 'canEdit'>;

export interface DueDialogProps {
  draft: string;
  error: string | null;
  canEdit: boolean;
  optional: DueOptionalControls;
  ifMissed: IfMissedControls | null;
  calendar: DueCalendarControls;
  time: DueTimeControls;
  repeat: RepeatControls;
  repeatEnds: RepeatEndsControls | null;
  custom: CustomRepeatControls | null;
  setPresses: number;
  focusedPart?: DueDialogPart;
  onChangeDraft: (draft: string) => void;
  onClearDraft: () => void;
  onSet: () => void;
  onDismiss: () => void;
}

export interface DueCalendarControls {
  today: string;
  month: string;
  shadedDates: string[];
  firstDayOfWeek: DayOfTheWeek;
  onChooseShortcut: (shortcut: DateShortcut) => void;
  onShiftMonth: (change: number) => void;
  onShowThisMonth: () => void;
}

export interface DueDateFieldsProps extends Pick<
  DueDialogProps,
  'draft' | 'error' | 'time' | 'canEdit' | 'onChangeDraft' | 'onClearDraft' | 'onSet'
> {
  dateRef: RefObject<ComponentRef<typeof TextInput> | null>;
}

export interface DueFormProps extends Omit<
  DueDialogProps,
  'custom' | 'setPresses' | 'focusedPart' | 'onDismiss'
> {
  dateRef: DueDateFieldsProps['dateRef'];
  repeatRef: DueFieldRef;
  endsRef: DueFieldRef;
}

export interface DueCalendarProps extends Omit<DueCalendarControls, 'onChooseShortcut'> {
  draft: string;
  canEdit: boolean;
  isInPage?: boolean;
  onPressDate: (date: string) => void;
  firstDate?: string;
  chosenDates?: string[];
}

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
  isToday: boolean;
  isBeforeFirstDate: boolean;
  canEdit: boolean;
  onPressDate: (date: string) => void;
}

export interface DueShortcutsProps {
  today: string;
  canEdit: boolean;
  onChooseShortcut: (shortcut: DateShortcut) => void;
}

export interface DueShortcutChoice {
  shortcut: DateShortcut;
  label: string;
  icon: ComponentType<IconProps>;
  isDateShown: boolean;
}

export const dialRadius: DialRadii = { outer: 92, inner: 60 };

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

export interface OverduePillProps {
  text: string;
  isLarge?: boolean;
}

export const overduePillPadding = 7;
