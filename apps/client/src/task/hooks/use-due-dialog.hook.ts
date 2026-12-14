import {
  createDueDialogMachine,
  type DueField,
  toDueCalendarSettings,
} from '@run-my-day/core/due-dialog';
import type { DateShortcut, DueDraft } from '@run-my-day/core/task';
import { useMachine } from '@xstate/react';
import { createRef, useEffect, useRef, useState } from 'react';

import { useAppClients } from '../../app.context';
import type {
  DueCalendarControls,
  DueDialogInput,
  DueFieldRefs,
  FocusRequest,
} from '../due.domain';

export function useDueDialog({ due, onChangeDue }: DueDialogInput) {
  const { dayAndTimeApi, deviceTimeZone, clock } = useAppClients();
  const changeDue = useRef(onChangeDue);
  changeDue.current = onChangeDue;
  const [fieldRefs] = useState<DueFieldRefs>(() => ({ date: createRef(), time: createRef() }));
  const [focusRequest, setFocusRequest] = useState<FocusRequest | null>(null);
  const [machine] = useState(() =>
    createDueDialogMachine(
      {
        setDue: (nextDue: DueDraft) => changeDue.current(nextDue, 'tapped'),
        returnFocus: (field: DueField) => setFocusRequest({ field }),
      },
      dayAndTimeApi
    )
  );
  const [snapshot, send] = useMachine(machine);
  const { field, draft, error, month, dayAndTimeHistory } = snapshot.context;
  const { today, firstDayOfWeek } = toDueCalendarSettings({
    dayAndTimeHistory,
    deviceTimeZone: deviceTimeZone.readTimeZone(),
    now: clock.now().toISOString(),
  });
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
    focusField: (focused: DueField) => send({ type: 'fieldFocused', field: focused, due, today }),
    open: (opened: DueField) => send({ type: 'opened', field: opened, due, today }),
    changeDraft: (text: string) => send({ type: 'draftChanged', draft: text }),
    set: () => send({ type: 'setPressed', due }),
    dismiss: () => send({ type: 'dismissed' }),
  };
}
