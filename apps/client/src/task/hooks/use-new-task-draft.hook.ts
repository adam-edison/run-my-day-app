import {
  type DueDraft,
  emptyNewTaskDraft,
  type NewTaskDraft,
  type NewTaskStatus,
  type Repeat,
  type TaskPriority,
} from '@run-my-day/core/task';
import { type Dispatch, type SetStateAction, useState } from 'react';

import { useKeepOnExpiry, useKeptInput } from '../../authentication/hooks/use-kept-input.hook';

export function useNewTaskDraft(keptInputKey: string, onChange: () => void) {
  const [draft, setDraft] = useState(useKeptInput<NewTaskDraft>(keptInputKey) ?? emptyNewTaskDraft);
  useKeepOnExpiry(keptInputKey, isDraftTouched(draft) ? draft : null);

  const change = toDraftChanger(setDraft, onChange);

  return {
    draft,
    changeTitle: (title: string) => change({ title }),
    changeStatus: (status: NewTaskStatus) => change({ status }),
    changePriority: (priority: TaskPriority) => change({ priority }),
    changeDue: (due: DueDraft, repeat: Repeat | null) =>
      change({ due, repeat: due.date.trim() === '' ? null : repeat }),
    clear: () => setDraft(emptyNewTaskDraft),
    discard: () => change(emptyNewTaskDraft),
  };
}

function isDraftTouched({ title, status, priority, due, repeat }: NewTaskDraft): boolean {
  const { status: firstStatus, priority: firstPriority } = emptyNewTaskDraft;
  const isChosen = status !== firstStatus || priority !== firstPriority;
  return isChosen || title !== '' || due.date !== '' || repeat !== null;
}

function toDraftChanger(setDraft: Dispatch<SetStateAction<NewTaskDraft>>, onChange: () => void) {
  return (changes: Partial<NewTaskDraft>) => {
    setDraft(current => ({ ...current, ...changes }));
    onChange();
  };
}
