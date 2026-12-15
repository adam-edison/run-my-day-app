import { toDueCalendarSettings } from '@run-my-day/core/due-dialog';
import {
  type ChosenTaskStatus,
  type DueDraft,
  type Repeat,
  type TaskPriority,
  toNextDueText,
} from '@run-my-day/core/task';
import {
  createTaskEditorMachine,
  type SaveTiming,
  type StepDraft,
  type TaskDraft,
  type TaskEditorState,
  toTaskEditorStatus,
} from '@run-my-day/core/task-editor';
import { toDayAndTimeHistory } from '@run-my-day/core/day-and-time';
import { useMachine } from '@xstate/react';
import { usePreventRemove } from 'expo-router';
import { useEffect, useRef, useState } from 'react';

import { useAppClients } from '../../app.context';
import {
  useAddressKey,
  useKeepOnExpiry,
  useRestoreKeptInput,
} from '../../authentication/hooks/use-kept-input.hook';
import type { CompletionView } from '../completion.domain';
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
  const { completedDue } = snapshot.context;
  const timeZone = deviceTimeZone.readTimeZone();
  const calendarSettings = toDueCalendarSettings({
    dayAndTimeHistory,
    deviceTimeZone: timeZone,
    now: clock.now().toISOString(),
  });
  const stepActions = useStepActions(actor);
  const blockedLeave = useRef<(() => void) | null>(null);
  const isOpen = snapshot.matches('open');
  const keptInputKey = useAddressKey('task-draft');
  useKeepOnExpiry(keptInputKey, isOpen && status.saveStatus !== 'saved' ? draft : null);
  useRestoreKeptInput<TaskDraft>(keptInputKey, isOpen, kept =>
    send({ type: 'titleChanged', draft: kept })
  );
  const errors = { titleError, stepsError, dueDateError, dueTimeError };
  const state: TaskEditorState = {
    ...draft,
    ...errors,
    ...status,
    rejection,
    unconfirmedChange,
    completedDue,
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
    calendarSettings,
    dayAndTimeHistory: toDayAndTimeHistory(dayAndTimeHistory, timeZone),
    completion: toCompletionView(state, calendarSettings.today),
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
    changePriority(priority: TaskPriority): void {
      const latest = actor.getSnapshot().context.draft;
      send({ type: 'priorityChanged', draft: { ...latest, priority } });
    },
    completeTask(): void {
      send({ type: 'taskCompleteConfirmed' });
    },
    changeDue(due: DueDraft, timing: SaveTiming, repeat?: Repeat | null): void {
      const latest = actor.getSnapshot().context.draft;
      const draft = { ...latest, due, repeat: repeat === undefined ? latest.repeat : repeat };
      send({ type: 'dueChanged', draft, timing });
    },
    closeCompletion(): void {
      send({ type: 'completionClosed' });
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

function toCompletionView(state: TaskEditorState, calendarToday: string): CompletionView {
  const { completionPhase, due } = state;
  const isMoving = completionPhase === 'moving';
  const nextDue = { date: due.date, time: due.time === '' ? null : due.time };
  const nextDueText =
    completionPhase === 'hidden' ? null : toNextDueText({ due: nextDue, calendarToday });
  return {
    status: isMoving ? 'done' : state.status,
    completedDue: isMoving ? state.completedDue : null,
    isSlidingIn: completionPhase === 'moved',
    nextDueText,
  };
}
