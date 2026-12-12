import type { DueDraft, Task } from '@run-my-day/core/task';
import {
  createTaskEditorMachine,
  hasTaskChanges,
  type StepDraft,
  type TaskEditorState,
  toDueDraft,
  toStepDrafts,
} from '@run-my-day/core/task-editor';
import { useMachine } from '@xstate/react';
import { useEffect, useState } from 'react';

import { useAppClients } from '../../app.context';
import { useStepActions } from './use-step-actions.hook';

export function useTaskEditor(id: string, onDone: () => void) {
  const [title, setTitle] = useState('');
  const [steps, setSteps] = useState<StepDraft[]>([]);
  const [due, setDue] = useState<DueDraft>({ date: '', time: '' });
  const [savedTask, setSavedTask] = useState<Task | null>(null);

  const { taskApi, copiedSteps } = useAppClients();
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
        copySteps: (copied: StepDraft[]) => copiedSteps.copy(copied),
      },
      { id }
    )
  );
  const [snapshot, send, actor] = useMachine(machine);
  const phase = typeof snapshot.value === 'string' ? snapshot.value : 'ready';
  const stepMode = typeof snapshot.value === 'string' ? null : snapshot.value.ready;
  const { titleError, stepsError, dueDateError, dueTimeError, rejection, unconfirmedChange } =
    snapshot.context;
  const { selectedKeys } = snapshot.context;
  const stepActions = useStepActions({ steps, setSteps, actor });
  const draft = { title, steps, due };
  const state: TaskEditorState = {
    phase,
    stepMode,
    selectedKeys,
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
    stepActions,
    state,
    hasChanges,
    retryLoad(): void {
      send({ type: 'retried' });
    },
    changeTitle(value: string): void {
      const current = actor.getSnapshot();

      if (current.matches('ready')) {
        setTitle(value);
        send({ type: 'titleChanged' });
      }
    },
    changeDue(value: DueDraft): void {
      const current = actor.getSnapshot();

      if (current.matches('ready')) {
        setDue(value);
        send({ type: 'dueChanged' });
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
