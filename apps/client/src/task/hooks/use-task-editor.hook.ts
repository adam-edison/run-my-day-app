import { toDueCalendarSettings } from '@run-my-day/core/due-dialog';
import type { ChosenTaskStatus, DueDraft, Repeat } from '@run-my-day/core/task';
import {
  createTaskEditorMachine,
  type SaveTiming,
  type StepDraft,
  type TaskEditorState,
  toTaskEditorStatus,
} from '@run-my-day/core/task-editor';
import { useMachine } from '@xstate/react';
import { useState } from 'react';

import { useAppClients } from '../../app.context';
import { useBlockedLeave } from '../../navigation/hooks/use-blocked-leave.hook';
import { useStepActions } from './use-step-actions.hook';

export function useTaskEditor(id: string, onDone: () => void) {
  const { taskApi, dayAndTimeApi, deviceTimeZone, clock, copiedSteps, ids } = useAppClients();
  const [machine] = useState(() =>
    createTaskEditorMachine(
      { taskApi, dayAndTimeApi },
      { copySteps: (copied: StepDraft[]) => copiedSteps.copy(copied) },
      { id, editEventId: ids.createId() }
    )
  );
  const [snapshot, send, actor] = useMachine(machine);
  const status = toTaskEditorStatus(snapshot);
  const { draft, titleError, stepsError, dueDateError, dueTimeError } = snapshot.context;
  const { rejection, unconfirmedChange, selectedKeys, dayAndTimeHistory } = snapshot.context;
  const calendarSettings = toDueCalendarSettings({
    dayAndTimeHistory,
    deviceTimeZone: deviceTimeZone.readTimeZone(),
    now: clock.now().toISOString(),
  });
  const stepActions = useStepActions(actor);
  const errors = { titleError, stepsError, dueDateError, dueTimeError };
  const state: TaskEditorState = {
    ...draft,
    ...errors,
    ...status,
    rejection,
    unconfirmedChange,
    selectedKeys,
  };

  const leaveActions = useBlockedLeave({
    isLeaveBlocked: status.isLeaveBlocked,
    isDone: status.phase === 'done',
    onDone,
    send,
  });

  return {
    ...leaveActions,
    stepActions,
    state,
    calendarSettings,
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
    completeTask(): void {
      send({ type: 'taskCompleteConfirmed' });
    },
    changeDue(due: DueDraft, timing: SaveTiming, repeat?: Repeat | null): void {
      const latest = actor.getSnapshot().context.draft;
      const draft = { ...latest, due, repeat: repeat === undefined ? latest.repeat : repeat };
      send({ type: 'dueChanged', draft, timing });
    },
    undo(): void {
      send({ type: 'undoRequested' });
    },
    redo(): void {
      send({ type: 'redoRequested' });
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
