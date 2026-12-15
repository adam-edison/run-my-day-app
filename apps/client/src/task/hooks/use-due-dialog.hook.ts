import {
  type ClockMode,
  createDueDialogMachine,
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

import { useScreenSizeName } from '../../theme/hooks/use-screen-size-name.hook';

import type {
  DueCalendarControls,
  DueDialogInput,
  DueFieldRef,
  DueTimeControls,
} from '../due.domain';
import type { RepeatControls, RepeatEndsControls } from '../repeat.domain';

export function useDueDialog({ due, repeat, calendarSettings, onChangeDue }: DueDialogInput) {
  const { today, firstDayOfWeek } = calendarSettings;
  const isTyping = useScreenSizeName() !== 'phone';
  const changeDue = useRef(onChangeDue);
  changeDue.current = onChangeDue;
  const [fieldRef] = useState<DueFieldRef>(() => createRef());
  const [focusRequests, setFocusRequests] = useState(0);
  const [machine] = useState(() =>
    createDueDialogMachine({
      setDue: (nextDue: DueDraft, nextRepeat: Repeat | null) =>
        changeDue.current(nextDue, 'tapped', nextRepeat),
      returnFocus: () => setFocusRequests(count => count + 1),
    })
  );
  const [snapshot, send] = useMachine(machine);
  const { draft, error, month } = snapshot.context;
  const clockMode: ClockMode = snapshot.matches({ open: { clock: 'minute' } }) ? 'minute' : 'hour';
  const time: DueTimeControls = {
    draft: snapshot.context.timeDraft,
    error: snapshot.context.timeError,
    isClockOpen: snapshot.matches({ open: 'clock' }),
    clockMode,
    onChange: (changed: string) => send({ type: 'timeChanged', time: changed }),
    onOpenClock: () => send({ type: 'clockOpened' }),
    onChooseHour: (hour: number) => send({ type: 'hourChosen', hour }),
    onChooseMinute: (minute: number) => send({ type: 'minuteChosen', minute }),
    onChooseClockMode: (mode: ClockMode) =>
      send({ type: mode === 'hour' ? 'hourModeChosen' : 'minuteModeChosen' }),
    onSetClock: () => send({ type: 'clockSet' }),
    onCloseClock: () => send({ type: 'clockClosed' }),
  };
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
    if (focusRequests > 0) {
      fieldRef.current?.focus();
    }
  }, [focusRequests, fieldRef]);

  return {
    fieldRef,
    isOpen: snapshot.matches('open'),
    draft,
    error,
    calendar,
    time,
    repeat: repeatControls,
    repeatEnds: isEndsShown(snapshot.context) ? repeatEnds : null,
    isTyping: snapshot.context.isTyping,
    focusField: () => send({ type: 'fieldFocused', due, repeat, today, isTyping }),
    open: () => send({ type: 'opened', due, repeat, today, isTyping }),
    startTyping: () => send({ type: 'typingStarted' }),
    changeDraft: (text: string) => send({ type: 'draftChanged', draft: text }),
    set: () => send({ type: 'setPressed', repeat, today, firstDayOfWeek }),
    dismiss: () => send({ type: 'dismissed' }),
  };
}
