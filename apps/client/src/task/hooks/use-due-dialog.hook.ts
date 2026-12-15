import {
  type ClockMode,
  createDueDialogMachine,
  type DueField,
  isEndsShown,
  isLastTimeChosen,
  lastTimeNote,
  toEditedEnds,
  toShadedDialogDates,
  toShownPreset,
} from '@run-my-day/core/due-dialog';
import {
  type DateShortcut,
  type DueDraft,
  type Repeat,
  repeatEndsChoiceSchema,
  repeatPresetSchema,
  toPresetChoices,
} from '@run-my-day/core/task';
import { useMachine } from '@xstate/react';
import { createRef, useEffect, useRef, useState } from 'react';

import type {
  DueCalendarControls,
  DueDialogInput,
  DueFieldRefs,
  FocusRequest,
} from '../due.domain';
import type { RepeatControls, RepeatEndsControls } from '../repeat.domain';

export function useDueDialog({ due, repeat, calendarSettings, onChangeDue }: DueDialogInput) {
  const { today, firstDayOfWeek } = calendarSettings;
  const changeDue = useRef(onChangeDue);
  changeDue.current = onChangeDue;
  const [fieldRefs] = useState<DueFieldRefs>(() => ({ date: createRef(), time: createRef() }));
  const [focusRequest, setFocusRequest] = useState<FocusRequest | null>(null);
  const [machine] = useState(() =>
    createDueDialogMachine({
      setDue: (nextDue: DueDraft, nextRepeat: Repeat | null) =>
        changeDue.current(nextDue, 'tapped', nextRepeat),
      returnFocus: (field: DueField) => setFocusRequest({ field }),
    })
  );
  const [snapshot, send] = useMachine(machine);
  const { field, draft, error, month } = snapshot.context;
  const clockMode: ClockMode = snapshot.matches({ open: 'minute' }) ? 'minute' : 'hour';
  const calendar: DueCalendarControls = {
    month,
    shadedDates: snapshot.matches('open')
      ? toShadedDialogDates({ ...snapshot.context, firstDayOfWeek })
      : [],
    firstDayOfWeek,
    onChooseShortcut: (shortcut: DateShortcut) => send({ type: 'shortcutChosen', shortcut, today }),
    onShiftMonth: (change: number) => send({ type: 'monthShifted', change }),
    onShowThisMonth: () => send({ type: 'thisMonthPressed', today }),
  };
  const repeatEnds: RepeatEndsControls = {
    ends: toEditedEnds(snapshot.context),
    error: snapshot.context.endsError,
    note: isLastTimeChosen(snapshot.context, calendarSettings) ? lastTimeNote : null,
    calendar: {
      isOpen: snapshot.matches({ open: 'endCalendar' }),
      month: snapshot.context.endMonth,
      firstDayOfWeek,
      onOpen: () => send({ type: 'endCalendarOpened', today }),
      onShiftMonth: (change: number) => send({ type: 'endMonthShifted', change }),
      onShowThisMonth: () => send({ type: 'endThisMonthPressed', today }),
      onPressDate: (date: string) => send({ type: 'endDatePressed', date }),
      onClose: () => send({ type: 'endCalendarClosed' }),
    },
    onChooseEnds: (choice: string) =>
      send({ type: 'endsChosen', choice: repeatEndsChoiceSchema.parse(choice) }),
    onChangeDate: (date: string) => send({ type: 'endDateChanged', date }),
    onChangeCount: (count: string) => send({ type: 'endCountChanged', count }),
  };
  const preset = toShownPreset(snapshot.context);
  const repeatControls: RepeatControls = {
    preset,
    choices: toPresetChoices({ preset, dueDate: draft, repeat: snapshot.context.repeat }),
    onChoosePreset: (chosen: string) => {
      const chosenPreset = repeatPresetSchema.parse(chosen);
      send({ type: 'presetChosen', preset: chosenPreset });
    },
  };

  useEffect(() => {
    if (focusRequest !== null) {
      fieldRefs[focusRequest.field].current?.focus();
    }
  }, [focusRequest, fieldRefs]);

  return {
    fieldRefs,
    openField: snapshot.matches('open') ? field : null,
    draft,
    error,
    calendar,
    repeat: repeatControls,
    repeatEnds: isEndsShown(snapshot.context) ? repeatEnds : null,
    clockMode,
    focusField: (focused: DueField) =>
      send({ type: 'fieldFocused', field: focused, due, repeat, today }),
    open: (opened: DueField) => send({ type: 'opened', field: opened, due, repeat, today }),
    changeDraft: (text: string) => send({ type: 'draftChanged', draft: text }),
    chooseHour: (hour: number) => send({ type: 'hourChosen', hour }),
    chooseMinute: (minute: number) => send({ type: 'minuteChosen', minute }),
    chooseClockMode: (mode: ClockMode) =>
      send({ type: mode === 'hour' ? 'hourModeChosen' : 'minuteModeChosen' }),
    set: () => send({ type: 'setPressed', due, repeat, today, firstDayOfWeek }),
    dismiss: () => send({ type: 'dismissed' }),
  };
}
