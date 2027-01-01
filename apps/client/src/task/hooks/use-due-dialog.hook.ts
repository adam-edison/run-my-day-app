import {
  type ClockMode,
  createDueDialogMachine,
  isEndsShown,
  isLastTimeChosen,
  isMissedShown,
  lastTimeNote,
  toCustomBoxText,
  toDueHereText,
  toDueTimeZoneOptions,
  toDueTimeZoneText,
  toDraftCompletedCount,
  toEditedEnds,
  toEndCalendarHint,
  toEndsBoxText,
  toFirstEndDate,
  toShadedDialogDates,
  toShownMissedSetting,
  toShownPreset,
  automaticDueTimeZone,
} from '@run-my-day/core/due-dialog';
import {
  type DateShortcut,
  type DueDraft,
  missedChoiceSchema,
  type Repeat,
  repeatEndsChoiceSchema,
  repeatPresetSchema,
  toPresetChoices,
} from '@run-my-day/core/task';
import { useMachine } from '@xstate/react';
import { createRef, useEffect, useRef, useState } from 'react';

import type {
  DueCalendarControls,
  DueDialogControls,
  DueDialogInput,
  DueFieldRef,
  DueTimeControls,
  DueTimeZoneControls,
} from '../due.domain';
import {
  type MissedControls,
  type RepeatControls,
  type RepeatEndsControls,
  toChoiceLabel,
} from '../repeat.domain';
import { useCustomRepeat } from './use-custom-repeat.hook';

export function useDueDialog({ due, repeat, calendarSettings, onChangeDue }: DueDialogInput) {
  const { moment, today, firstDayOfWeek } = calendarSettings;
  const changeDue = useRef(onChangeDue);
  changeDue.current = onChangeDue;
  const [fieldRef] = useState<DueFieldRef>(() => createRef());
  const [focusRequests, setFocusRequests] = useState(0);
  const [setPresses, setSetPresses] = useState(0);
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
    onLeave: () => send({ type: 'timeLeft' }),
    onOpenClock: () => send({ type: 'clockOpened' }),
    onChooseHour: (hour: number) => send({ type: 'hourChosen', hour }),
    onChooseMinute: (minute: number) => send({ type: 'minuteChosen', minute }),
    onChooseClockMode: (mode: ClockMode) =>
      send({ type: mode === 'hour' ? 'hourModeChosen' : 'minuteModeChosen' }),
    onSetClock: () => send({ type: 'clockSet' }),
    onCloseClock: () => send({ type: 'clockClosed' }),
  };
  const timeZone: DueTimeZoneControls = {
    valueText: toDueTimeZoneText(snapshot.context.timeZone),
    selectedValue: snapshot.context.timeZone ?? automaticDueTimeZone,
    readOptions: () =>
      toDueTimeZoneOptions(moment).map(choice => ({ ...choice, isChoosable: true })),
    onChoose: (value: string) =>
      send({ type: 'timeZoneChosen', timeZone: value === automaticDueTimeZone ? null : value }),
  };
  const calendar: DueCalendarControls = {
    today,
    month,
    shadedDates: snapshot.matches('open')
      ? toShadedDialogDates({ ...snapshot.context, firstDayOfWeek })
      : [],
    firstDayOfWeek,
    onChooseShortcut: (shortcut: DateShortcut) => send({ type: 'shortcutChosen', shortcut, today }),
    onShiftMonth: (change: number) => send({ type: 'monthShifted', change }),
    onShowThisMonth: () => send({ type: 'thisMonthPressed', today }),
  };
  const ends = toEditedEnds(snapshot.context);
  const completedCount = toDraftCompletedCount(snapshot.context);
  const repeatEnds: RepeatEndsControls = {
    ends,
    boxText: toEndsBoxText(ends, today, completedCount),
    error: snapshot.context.endsError,
    note: isLastTimeChosen(snapshot.context, calendarSettings) ? lastTimeNote : null,
    calendar: {
      isOpen: snapshot.matches({ open: 'endCalendar' }),
      today,
      hint: toEndCalendarHint(draft, today),
      firstDate: toFirstEndDate(draft),
      month: snapshot.context.endMonth,
      firstDayOfWeek,
      onShiftMonth: (change: number) => send({ type: 'endMonthShifted', change }),
      onShowThisMonth: () => send({ type: 'endThisMonthPressed', today }),
      onPressDate: (date: string) => send({ type: 'endDatePressed', date }),
      onClose: () => send({ type: 'endCalendarClosed' }),
    },
    count: {
      isOpen: snapshot.matches({ open: 'endCount' }),
      draft: ends.count,
      error: snapshot.context.countError,
      onChange: (count: string) => send({ type: 'endCountChanged', count }),
      onSet: () => send({ type: 'endCountSet' }),
      onClose: () => send({ type: 'endCountClosed' }),
      onPressOutside: () => send({ type: 'endCountLeft' }),
    },
    onChooseEnds: (choice: string) =>
      send({ type: 'endsChosen', choice: repeatEndsChoiceSchema.parse(choice), today }),
  };
  const preset = toShownPreset(snapshot.context);
  const presetChoices = toPresetChoices(draft);
  const repeatControls: RepeatControls = {
    preset,
    choices: presetChoices,
    valueText:
      preset === 'custom'
        ? toCustomBoxText(snapshot.context)
        : toChoiceLabel(presetChoices, preset),
    onChoosePreset: (chosen: string) => {
      const chosenPreset = repeatPresetSchema.parse(chosen);
      send(
        chosenPreset === 'custom'
          ? { type: 'customChosen' }
          : { type: 'presetChosen', preset: chosenPreset }
      );
    },
  };
  const custom = useCustomRepeat(snapshot.children.customRepeat, calendarSettings, () =>
    send({ type: 'customLeft' })
  );
  const missed: MissedControls = {
    ...toShownMissedSetting(snapshot.context),
    onChooseMissed: (choice: string) =>
      send({ type: 'missedChosen', choice: missedChoiceSchema.parse(choice) }),
  };

  useEffect(() => {
    send({ type: 'dayStarted', today });
  }, [send, today]);

  useEffect(() => {
    if (focusRequests > 0) {
      fieldRef.current?.focus();
    }
  }, [focusRequests, fieldRef]);

  const dialogProps: DueDialogControls = {
    draft,
    error,
    calendar,
    time,
    timeZone: time.draft.trim() === '' ? null : timeZone,
    hereText: toDueHereText(snapshot.context, moment),
    repeat: repeatControls,
    missed: isMissedShown(snapshot.context) ? missed : null,
    repeatEnds: isEndsShown(snapshot.context) ? repeatEnds : null,
    custom,
    setPresses,
    onChangeDraft: (text: string) => send({ type: 'draftChanged', draft: text }),
    onClearDraft: () => send({ type: 'dateCleared' }),
    onSet: () => {
      send({ type: 'setPressed', repeat });
      setSetPresses(count => count + 1);
    },
    onDismiss: () => send({ type: 'dismissed' }),
  };

  return {
    fieldRef,
    isOpen: snapshot.matches('open'),
    dialogProps,
    returnFocus: () => setFocusRequests(count => count + 1),
    open: () => send({ type: 'opened', due, repeat, today }),
  };
}
