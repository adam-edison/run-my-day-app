import type {
  DueDraft,
  NewTaskDraft,
  NewTaskStatus,
  Repeat,
  TaskPriority,
} from '@run-my-day/core/task';
import { type Dispatch, type SetStateAction, useState } from 'react';

import { useKeepOnExpiry, useKeptInput } from '../../authentication/hooks/use-kept-input.hook';

const emptyDraft: NewTaskDraft = {
  title: '',
  status: 'inbox',
  priority: 'none',
  due: { date: '', time: '' },
  repeat: null,
};

export function useNewTaskDraft(keptInputKey: string, onChange: () => void) {
  const [draft, setDraft] = useState(useKeptInput<NewTaskDraft>(keptInputKey) ?? emptyDraft);
  useKeepOnExpiry(keptInputKey, isDraftTouched(draft) ? draft : null);

  const change = toDraftChanger(setDraft, onChange);

  return {
    draft,
    changeTitle: (title: string) => change({ title }),
    changeStatus: (status: NewTaskStatus) => change({ status }),
    changePriority: (priority: TaskPriority) => change({ priority }),
    changeDue: (due: DueDraft, repeat: Repeat | null) => change({ due, repeat }),
    clear: () => setDraft(emptyDraft),
    discard: () => change(emptyDraft),
  };
}

function isDraftTouched({ title, status, priority, due, repeat }: NewTaskDraft): boolean {
  return (
    title !== '' || status !== 'inbox' || priority !== 'none' || due.date !== '' || repeat !== null
  );
}

function toDraftChanger(setDraft: Dispatch<SetStateAction<NewTaskDraft>>, onChange: () => void) {
  return (changes: Partial<NewTaskDraft>) => {
    setDraft(current => ({ ...current, ...changes }));
    onChange();
  };
}
