import type { DueDraft, NewTaskDraft, NewTaskStatus, Repeat } from '@run-my-day/core/task';
import { type Dispatch, type SetStateAction, useState } from 'react';

import { useKeepOnExpiry, useKeptInput } from '../../authentication/hooks/use-kept-input.hook';

export function useNewTaskDraft(
  keptInputKey: string,
  firstStatus: NewTaskStatus,
  onChange: () => void
) {
  const emptyDraft = toEmptyDraft(firstStatus);
  const [draft, setDraft] = useState(useKeptInput<NewTaskDraft>(keptInputKey) ?? emptyDraft);
  const isTouched = draft.title !== '' || draft.due.date !== '' || draft.status !== firstStatus;
  useKeepOnExpiry(keptInputKey, isTouched ? draft : null);

  const change = toDraftChanger(setDraft, onChange);

  return {
    draft,
    changeTitle: (title: string) => change({ title }),
    changeStatus: (status: NewTaskStatus) => change({ status }),
    changeDue: (due: DueDraft, repeat: Repeat | null) => change({ due, repeat }),
    clear: () => setDraft(emptyDraft),
    discard: () => change(emptyDraft),
  };
}

function toEmptyDraft(status: NewTaskStatus): NewTaskDraft {
  return { title: '', status, due: { date: '', time: '' }, repeat: null };
}

function toDraftChanger(setDraft: Dispatch<SetStateAction<NewTaskDraft>>, onChange: () => void) {
  return (changes: Partial<NewTaskDraft>) => {
    setDraft(current => ({ ...current, ...changes }));
    onChange();
  };
}
