import type { DueDraft } from '@run-my-day/core/task';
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
  const { taskApi, copiedSteps } = useAppClients();
  const [machine] = useState(() =>
    createTaskEditorMachine(
      taskApi,
      { copySteps: (copied: StepDraft[]) => copiedSteps.copy(copied) },
      { id }
    )
  );
  const [snapshot, send, actor] = useMachine(machine);
  const status = toTaskEditorStatus(snapshot);
  const { draft, ...contents } = snapshot.context;
  const stepActions = useStepActions(actor);
  const blockedLeave = useRef<(() => void) | null>(null);
  const isLeaveBlocked = status.phase !== 'done' && status.saveStatus !== 'saved';
  const state: TaskEditorState = { ...contents, ...draft, ...status };

  usePreventRemove(isLeaveBlocked, ({ repeat }) => {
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
    changeDue(due: DueDraft): void {
      const latest = actor.getSnapshot().context.draft;
      send({ type: 'dueChanged', draft: { ...latest, due } });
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
