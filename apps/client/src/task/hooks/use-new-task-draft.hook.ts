import { withoutAddedText } from '@run-my-day/core/name-capture';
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
  const submittedTitle = useRef('');
  useKeepOnExpiry(keptInputKey, isDraftTouched(draft) ? { draft, chosenFields } : null);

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
    changeCategory: (categoryId: string | null) => choose('category', { categoryId }),
    changeTags: (tagIds: string[]) => choose('tags', { tagIds }),
    markSubmitted: () => {
      submittedTitle.current = draft.title;
    },
    discardAdded: () => {
      const addedTitle = submittedTitle.current;
      setChosenFields([]);
      setDraft(({ title }) => ({
        ...emptyNewTaskDraft,
        title: withoutAddedText(title, addedTitle),
      }));
      onChange();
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

function isDraftTouched(draft: NewTaskDraft): boolean {
  const filled = { ...emptyNewTaskDraft, ...draft };
  return JSON.stringify(filled) !== JSON.stringify(emptyNewTaskDraft);
}

function toDraftChanger(setDraft: Dispatch<SetStateAction<NewTaskDraft>>, onChange: () => void) {
  return (changes: Partial<NewTaskDraft>) => {
    setDraft(current => ({ ...current, ...changes }));
    onChange();
  };
}
