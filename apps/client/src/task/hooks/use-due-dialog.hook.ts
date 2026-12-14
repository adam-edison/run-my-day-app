import { createDueDialogMachine, type DueField } from '@run-my-day/core/due-dialog';
import type { DueDraft } from '@run-my-day/core/task';
import { useMachine } from '@xstate/react';
import { createRef, useEffect, useRef, useState } from 'react';

import type { DueDialogInput, DueFieldRefs, FocusRequest } from '../due.domain';

export function useDueDialog({ due, onChangeDue }: DueDialogInput) {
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
  const { field, draft, error } = snapshot.context;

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
    focusField: (focused: DueField) => send({ type: 'fieldFocused', field: focused, due }),
    open: (opened: DueField) => send({ type: 'opened', field: opened, due }),
    changeDraft: (text: string) => send({ type: 'draftChanged', draft: text }),
    set: () => send({ type: 'setPressed', due }),
    dismiss: () => send({ type: 'dismissed' }),
  };
}
