import type { DueDraft, Task } from '@run-my-day/core/task';
import {
  addStepDraft,
  changeStepEstimateDraft,
  createTaskEditorMachine,
  deleteStepDraft,
  hasTaskChanges,
  moveStepDraft,
  pasteStepDrafts,
  renameStepDraft,
  type StepDraft,
  type TaskEditorState,
  toDueDraft,
  toStepDrafts,
} from '@run-my-day/core/task-editor';
import { useMachine } from '@xstate/react';
import { useEffect, useRef, useState } from 'react';

import { useAppClients } from '../../app.context';

export function useTaskEditor(id: string, onDone: () => void) {
  const [title, setTitle] = useState('');
  const [steps, setSteps] = useState<StepDraft[]>([]);
  const [due, setDue] = useState<DueDraft>({ date: '', time: '' });
  const [savedTask, setSavedTask] = useState<Task | null>(null);
  const addedStepCount = useRef(0);

  const { taskApi } = useAppClients();
  const [machine] = useState(() =>
    createTaskEditorMachine(
      taskApi,
      {
        fillTask: (task: Task) => {
          const drafts = toStepDrafts(task.steps);
          setSavedTask(task);
          setTitle(task.title);
          setSteps(drafts);
          const dueDraft = toDueDraft(task.due);
          setDue(dueDraft);
        },
      },
      { id }
    )
  );
  const [snapshot, send, actor] = useMachine(machine);
  const phase = snapshot.value;
  const { titleError, stepsError, dueDateError, dueTimeError, rejection, unconfirmedChange } =
    snapshot.context;
  const draft = { title, steps, due };
  const state: TaskEditorState = {
    phase,
    ...draft,
    titleError,
    stepsError,
    dueDateError,
    dueTimeError,
    rejection,
    unconfirmedChange,
  };

  useEffect(() => {
    if (phase === 'done') {
      onDone();
    }
  }, [phase, onDone]);

  const hasChanges = savedTask !== null && hasTaskChanges(savedTask, draft);

  return {
    state,
    hasChanges,
    retryLoad(): void {
      send({ type: 'retried' });
    },
    changeTitle(value: string): void {
      const current = actor.getSnapshot();

      if (current.value === 'ready') {
        setTitle(value);
        send({ type: 'titleChanged' });
      }
    },
    changeDue(value: DueDraft): void {
      const current = actor.getSnapshot();

      if (current.value === 'ready') {
        setDue(value);
        send({ type: 'dueChanged' });
      }
    },
    addStep(): void {
      const current = actor.getSnapshot();

      if (current.value === 'ready') {
        addedStepCount.current += 1;
        const added = addStepDraft(steps, `new-${addedStepCount.current}`);
        setSteps(added);
        send({ type: 'stepsChanged' });
      }
    },
    renameStep(key: string, value: string): void {
      const current = actor.getSnapshot();

      if (current.value === 'ready') {
        const renamed = renameStepDraft(steps, key, value);
        setSteps(renamed);
        send({ type: 'stepsChanged' });
      }
    },
    changeStepEstimate(key: string, estimateSeconds: number): void {
      const current = actor.getSnapshot();

      if (current.value === 'ready') {
        const changed = changeStepEstimateDraft(steps, key, estimateSeconds);
        setSteps(changed);
        send({ type: 'stepsChanged' });
      }
    },
    moveStep(key: string, toIndex: number): void {
      const current = actor.getSnapshot();

      if (current.value === 'ready') {
        const moved = moveStepDraft(steps, key, toIndex);
        setSteps(moved);
        send({ type: 'stepsChanged' });
      }
    },
    pasteSteps(afterKey: string, copiedSteps: StepDraft[]): void {
      const current = actor.getSnapshot();

      if (current.value === 'ready') {
        const firstKeyNumber = addedStepCount.current + 1;
        addedStepCount.current += copiedSteps.length;
        const pasted = pasteStepDrafts(steps, {
          afterKey,
          copiedSteps,
          toKey: index => `new-${firstKeyNumber + index}`,
        });
        setSteps(pasted);
        send({ type: 'stepsChanged' });
      }
    },
    deleteStep(key: string): void {
      const current = actor.getSnapshot();
      const deletion = deleteStepDraft(steps, key);

      if (current.value === 'ready' && deletion.type === 'deleted') {
        setSteps(deletion.steps);
        send({ type: 'stepsChanged' });
      } else {
        send({ type: 'stepDeleteRefused' });
      }
    },
    saveTask(): void {
      send({ type: 'submitted', draft });
    },
    requestLeave(): void {
      send({ type: 'leaveRequested', hasChanges });
    },
    cancelLeave(): void {
      send({ type: 'leaveCanceled' });
    },
    discardChanges(): void {
      send({ type: 'changesDiscarded' });
    },
    requestDelete(): void {
      send({ type: 'deleteRequested' });
    },
    cancelDelete(): void {
      send({ type: 'deleteCanceled' });
    },
    confirmDelete(): void {
      send({ type: 'deleteConfirmed' });
    },
  };
}
