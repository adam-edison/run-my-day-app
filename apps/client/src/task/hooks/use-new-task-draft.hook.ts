import {
  type DueDraft,
  emptyNewTaskDraft,
  type NewTaskDraft,
  type NewTaskStatus,
  type Repeat,
  type TaskPriority,
} from '@run-my-day/core/task';
import {
  type NewTaskValueField,
  type NewTaskValues,
  withNewTaskValues,
} from '@run-my-day/core/task-view-picker';
import { type Dispatch, type SetStateAction, useRef, useState } from 'react';

import { useKeepOnExpiry, useKeptInput } from '../../authentication/hooks/use-kept-input.hook';
import type { KeptNewTaskDraft } from '../task.domain';

export function useNewTaskDraft(keptInputKey: string, onChange: () => void) {
  const kept = useKeptInput<KeptNewTaskDraft>(keptInputKey);
  const [draft, setDraft] = useState(kept?.draft ?? emptyNewTaskDraft);
  const [chosenFields, setChosenFields] = useState(kept?.chosenFields ?? []);
  useKeepOnExpiry(keptInputKey, isDraftTouched(draft) ? { draft, chosenFields } : null);

  const submittedTitle = useRef('');
  const change = toDraftChanger(setDraft, onChange);
  const choose = toChooser(setChosenFields, change);

  return {
    draft,
    toDraft(values: NewTaskValues | null): NewTaskDraft {
      return withNewTaskValues(draft, chosenFields, values);
    },
    changeTitle: (title: string) => change({ title }),
    changeStatus: (status: NewTaskStatus) => choose('status', { status }),
    changePriority: (priority: TaskPriority) => choose('priority', { priority }),
    changeDue: (due: DueDraft, repeat: Repeat | null) =>
      choose('due', { due, repeat: due.date.trim() === '' ? null : repeat }),
    submit(values: NewTaskValues | null = null): NewTaskDraft {
      submittedTitle.current = draft.title;
      return withNewTaskValues(draft, chosenFields, values);
    },
    clear: () => {
      setChosenFields([]);
      setDraft(({ title }) => ({
        ...emptyNewTaskDraft,
        title: withoutSubmittedTitle(title, submittedTitle.current),
      }));
    },
    discard: () => {
      setChosenFields([]);
      change(emptyNewTaskDraft);
    },
  };
}

function toChooser(
  setChosenFields: Dispatch<SetStateAction<NewTaskValueField[]>>,
  change: (changes: Partial<NewTaskDraft>) => void
) {
  return (field: NewTaskValueField, changes: Partial<NewTaskDraft>) => {
    setChosenFields(fields => (fields.includes(field) ? fields : [...fields, field]));
    change(changes);
  };
}

function withoutSubmittedTitle(title: string, submitted: string): string {
  return title.startsWith(submitted) ? title.slice(submitted.length) : title;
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
