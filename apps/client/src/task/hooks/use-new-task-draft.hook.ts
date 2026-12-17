import {
  type DueDraft,
  emptyNewTaskDraft,
  type NewTaskDraft,
  type NewTaskStatus,
  type Repeat,
  type TaskPriority,
} from '@run-my-day/core/task';
import type { NewTaskValues } from '@run-my-day/core/task-view-picker';
import { type Dispatch, type SetStateAction, useRef, useState } from 'react';

import { useKeepOnExpiry, useKeptInput } from '../../authentication/hooks/use-kept-input.hook';
import type { NewTaskValueField } from '../task.domain';

export function useNewTaskDraft(keptInputKey: string, onChange: () => void) {
  const keptDraft = useKeptInput<NewTaskDraft>(keptInputKey);
  const [draft, setDraft] = useState(keptDraft ?? emptyNewTaskDraft);
  const [chosenFields, setChosenFields] = useState(() => toChosenFields(keptDraft));
  useKeepOnExpiry(keptInputKey, isDraftTouched(draft) ? draft : null);

  const submittedTitle = useRef('');
  const change = toDraftChanger(setDraft, onChange);
  const choose = toChooser(setChosenFields, change);

  return {
    draft,
    toDraft(values: NewTaskValues | null): NewTaskDraft {
      return withViewValues(draft, chosenFields, values);
    },
    changeTitle: (title: string) => change({ title }),
    changeStatus: (status: NewTaskStatus) => choose('status', { status }),
    changePriority: (priority: TaskPriority) => choose('priority', { priority }),
    changeDue: (due: DueDraft, repeat: Repeat | null) =>
      choose('due', { due, repeat: due.date.trim() === '' ? null : repeat }),
    submit(values: NewTaskValues | null = null): NewTaskDraft {
      submittedTitle.current = draft.title;
      return withViewValues(draft, chosenFields, values);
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

function withViewValues(
  draft: NewTaskDraft,
  chosenFields: NewTaskValueField[],
  values: NewTaskValues | null
): NewTaskDraft {
  if (values === null) {
    return draft;
  }

  return {
    ...draft,
    status: chosenFields.includes('status') ? draft.status : values.status,
    priority: chosenFields.includes('priority') ? draft.priority : values.priority,
    due: chosenFields.includes('due') ? draft.due : values.due,
  };
}

function toChosenFields(draft: NewTaskDraft | null): NewTaskValueField[] {
  if (draft === null) {
    return [];
  }

  const fields: [NewTaskValueField, boolean][] = [
    ['status', draft.status !== emptyNewTaskDraft.status],
    ['priority', draft.priority !== emptyNewTaskDraft.priority],
    ['due', draft.due.date !== ''],
  ];
  return fields.filter(([, isChosen]) => isChosen).map(([field]) => field);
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
