import type { ChosenTaskStatus, DueDraft } from '@run-my-day/core/task';
import {
  createTaskEditorMachine,
  type StepDraft,
  type TaskEditorState,
  toTaskEditorStatus,
} from '@run-my-day/core/task-editor';
import { useMachine } from '@xstate/react';
import { usePreventRemove } from 'expo-router';
import { useEffect, useRef, useState } from 'react';

import { useAppClients } from '../../app.context';
import { useStepActions } from './use-step-actions.hook';

export function useTaskEditor(id: string, onDone: () => void) {
  const { taskApi, copiedSteps, ids } = useAppClients();
  const [machine] = useState(() =>
    createTaskEditorMachine(
      taskApi,
      { copySteps: (copied: StepDraft[]) => copiedSteps.copy(copied) },
      { id, editEventId: ids.createId() }
    )
  );
  const [snapshot, send, actor] = useMachine(machine);
  const status = toTaskEditorStatus(snapshot);
  const { draft, titleError, stepsError, dueDateError, dueTimeError } = snapshot.context;
  const { rejection, unconfirmedChange, selectedKeys } = snapshot.context;
  const stepActions = useStepActions(actor);
  const blockedLeave = useRef<(() => void) | null>(null);
  const errors = { titleError, stepsError, dueDateError, dueTimeError };
  const state: TaskEditorState = {
    ...draft,
    ...errors,
    ...status,
    rejection,
    unconfirmedChange,
    selectedKeys,
  };

  usePreventRemove(status.isLeaveBlocked, ({ repeat }) => {
    blockedLeave.current = repeat;
    send({ type: 'leaveRequested' });
  });

  useEffect(() => {
    if (status.phase !== 'done') {
      return;
    }

    const repeatLeave = blockedLeave.current;
    blockedLeave.current = null;
    (repeatLeave ?? onDone)();
  }, [status.phase, onDone]);

  return {
    stepActions,
    state,
    retryLoad(): void {
      send({ type: 'retried' });
    },
    changeTitle(title: string): void {
      const latest = actor.getSnapshot().context.draft;
      send({ type: 'titleChanged', draft: { ...latest, title } });
    },
    changeStatus(status: ChosenTaskStatus): void {
      const latest = actor.getSnapshot().context.draft;
      send({ type: 'statusChanged', draft: { ...latest, status } });
    },
    reopenTask(status: ChosenTaskStatus): void {
      send({ type: 'taskReopenRequested', status });
    },
    completeTask(): void {
      send({ type: 'taskCompleteConfirmed' });
    },
    changeDue(due: DueDraft): void {
      const latest = actor.getSnapshot().context.draft;
      send({ type: 'dueChanged', draft: { ...latest, due } });
    },
    undo(): void {
      send({ type: 'undoRequested' });
    },
    redo(): void {
      send({ type: 'redoRequested' });
    },
    requestLeave(): void {
      blockedLeave.current = null;
      send({ type: 'leaveRequested' });
    },
    cancelLeave(): void {
      blockedLeave.current = null;
      send({ type: 'leaveCanceled' });
    },
    leaveWithoutChange(): void {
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
