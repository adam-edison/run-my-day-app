import { type ClockMode, createDueDialogMachine, type DueField } from '@run-my-day/core/due-dialog';
import type { DateShortcut, DueDraft } from '@run-my-day/core/task';
import { useMachine } from '@xstate/react';
import { createRef, useEffect, useRef, useState } from 'react';

import type {
  DueCalendarControls,
  DueDialogInput,
  DueFieldRefs,
  FocusRequest,
} from '../due.domain';

export function useDueDialog({ due, calendarSettings, onChangeDue }: DueDialogInput) {
  const { today, firstDayOfWeek } = calendarSettings;
  const changeDue = useRef(onChangeDue);
  changeDue.current = onChangeDue;
  const [fieldRefs] = useState<DueFieldRefs>(() => ({ date: createRef(), time: createRef() }));
  const [focusRequest, setFocusRequest] = useState<FocusRequest | null>(null);
  const [machine] = useState(() =>
    createDueDialogMachine({
      setDue: (nextDue: DueDraft) => changeDue.current(nextDue, 'tapped'),
      returnFocus: (field: DueField) => setFocusRequest({ field }),
    })
  );
  const [snapshot, send] = useMachine(machine);
  const { field, draft, error, month } = snapshot.context;
  const clockMode: ClockMode = snapshot.matches({ open: 'minute' }) ? 'minute' : 'hour';
  const calendar: DueCalendarControls = {
    month,
    firstDayOfWeek,
    onChooseShortcut: (shortcut: DateShortcut) => send({ type: 'shortcutChosen', shortcut, today }),
    onShiftMonth: (change: number) => send({ type: 'monthShifted', change }),
    onShowThisMonth: () => send({ type: 'thisMonthPressed', today }),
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
    clockMode,
    focusField: (focused: DueField) => send({ type: 'fieldFocused', field: focused, due, today }),
    open: (opened: DueField) => send({ type: 'opened', field: opened, due, today }),
    changeDraft: (text: string) => send({ type: 'draftChanged', draft: text }),
    chooseHour: (hour: number) => send({ type: 'hourChosen', hour }),
    chooseMinute: (minute: number) => send({ type: 'minuteChosen', minute }),
    chooseClockMode: (mode: ClockMode) =>
      send({ type: mode === 'hour' ? 'hourModeChosen' : 'minuteModeChosen' }),
    set: () => send({ type: 'setPressed', due }),
    dismiss: () => send({ type: 'dismissed' }),
  };
}
