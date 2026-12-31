import { type DueCalendarSettings, toDueCalendarSettings } from '@run-my-day/core/due-dialog';
import {
  type ChosenTaskStatus,
  type DueDraft,
  type Repeat,
  type Task,
  type TaskPriority,
  toDueHere,
  toNextDueText,
} from '@run-my-day/core/task';
import {
  createTaskEditorMachine,
  type KeptTaskDraft,
  type SaveTiming,
  type StepItem,
  type TaskEditorState,
  toTaskEditorDetails,
  toTaskEditorStatus,
} from '@run-my-day/core/task-editor';
import { toCalendarDate, toDayAndTimeHistory } from '@run-my-day/core/day-and-time';
import { useMachine } from '@xstate/react';
import { useCallback, useState } from 'react';

import { useAppClients } from '../../app.context';
import {
  useKeepOnExpiry,
  useRestoreKeptInput,
} from '../../authentication/hooks/use-kept-input.hook';
import { useMinuteRender } from '../../clock/hooks/use-minute-render.hook';
import { useRecordedRefusal } from '../../device-data/hooks/use-recorded-refusal.hook';
import type { TaskLabelValues } from '../../label/label.domain';
import { useNotice } from '../../layout/hooks/use-notice.hook';
import type { TaskCommentControls } from '../../task-comment/task-comment.domain';
import type { CompletionView, OpenStepsChoice } from '../completion.domain';
import { GROUP_DROP_REFUSED, isTaskEditorRejection } from '../task.messages';
import { useRefreshedTask } from './use-refreshed-task.hook';
import { useStepActions } from './use-step-actions.hook';
import { useTaskLeave } from './use-task-leave.hook';

export function useTaskEditor(id: string, onDone: () => void, comments: TaskCommentControls) {
  const { taskApi, dayAndTimeApi, deviceTimeZone, clock, copiedSteps, ids } = useAppClients();
  useMinuteRender(clock);
  const [machine] = useState(() =>
    createTaskEditorMachine(
      { taskApi, dayAndTimeApi },
      {
        copySteps: (copied: StepItem[]) => copiedSteps.copy(copied),
        createId: () => ids.createId(),
      },
      { id, editEventId: ids.createId() }
    )
  );
  const [snapshot, send, actor] = useMachine(machine);
  const status = toTaskEditorStatus(snapshot);
  const { draft, savedDraft } = snapshot.context;
  const { titleError, notesError, stepsError, dueDateError, dueTimeError } = snapshot.context;
  const { rejection, unconfirmedChange, selectedKeys, dayAndTimeHistory } = snapshot.context;
  const { completedDue, tooLongRoutineNames } = snapshot.context;
  const { lastCompletedAt, postponeCount = 0 } = snapshot.context.savedProgress;
  const timeZone = deviceTimeZone.readTimeZone();
  const moment = {
    dayAndTimeHistory,
    deviceTimeZone: timeZone,
    now: clock.now().toISOString(),
  };
  const calendarSettings = toDueCalendarSettings(moment);
  const dropNotice = useNotice();
  const stepActions = useStepActions(actor, () => dropNotice.show(GROUP_DROP_REFUSED));
  const isOpen = snapshot.matches('open');
  const showRefusal = useCallback(
    (refusal: string) => {
      if (refusal === 'undoOutdated') {
        send({ type: 'undoDropped' });
        return;
      }

      if (isTaskEditorRejection(refusal)) {
        send({ type: 'saveRefused', rejection: refusal, tooLongRoutineNames: [] });
      }
    },
    [send]
  );
  useRecordedRefusal(id, isOpen, showRefusal);
  const showRefreshed = useCallback((task: Task) => send({ type: 'itemRefreshed', task }), [send]);
  useRefreshedTask(id, isOpen, showRefreshed);
  const keptInputKey = `task-changes-${id}`;
  const unsaved = { saved: savedDraft, draft };
  useKeepOnExpiry(keptInputKey, isOpen && status.saveStatus !== 'saved' ? unsaved : null);
  useRestoreKeptInput<KeptTaskDraft>(keptInputKey, isOpen, kept =>
    send({ type: 'draftRestored', ...kept })
  );
  const errors = { titleError, notesError, stepsError, dueDateError, dueTimeError };
  const state: TaskEditorState = {
    ...draft,
    ...errors,
    ...status,
    rejection,
    tooLongRoutineNames,
    unconfirmedChange,
    completedDue,
    selectedKeys,
  };

  const leaveActions = useTaskLeave({
    actor,
    comments,
    isLeaveBlocked: status.isLeaveBlocked,
    isDone: status.phase === 'done',
    onDone,
  });

  const completion = toCompletionView(state, calendarSettings);
  const history = toDayAndTimeHistory(dayAndTimeHistory, timeZone);

  return {
    ...leaveActions,
    stepActions,
    dropNotice,
    state,
    calendarSettings,
    calendarDate: toCalendarDate(history, moment.now),
    dayAndTimeHistory: history,
    completion,
    details: toTaskEditorDetails(
      { ...draft, completedDue: completion.completedDue, lastCompletedAt, postponeCount },
      moment
    ),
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
    changeLabels(labels: Partial<TaskLabelValues>): void {
      const latest = actor.getSnapshot().context.draft;
      send({ type: 'labelsChanged', draft: { ...latest, ...labels } });
    },
    changeAnnouncesResuming(announcesResuming: boolean): void {
      const latest = actor.getSnapshot().context.draft;
      send({ type: 'announcesResumingChanged', draft: { ...latest, announcesResuming } });
    },
    changeNotes(notes: string): void {
      const latest = actor.getSnapshot().context.draft;
      send({ type: 'notesChanged', draft: { ...latest, notes } });
    },
    completeTask(openSteps: OpenStepsChoice): void {
      const keepsOpenSteps = openSteps === 'kept' ? true : undefined;
      send({ type: 'taskCompleteConfirmed', keepsOpenSteps });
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
    requestArchive(): void {
      send({ type: 'archiveRequested' });
    },
    cancelArchive(): void {
      send({ type: 'archiveCanceled' });
    },
    confirmArchive(): void {
      send({ type: 'archiveConfirmed' });
    },
  };
}

function toCompletionView(
  state: TaskEditorState,
  { moment, today }: DueCalendarSettings
): CompletionView {
  const { completionPhase, due } = state;
  const isMoving = completionPhase === 'moving';
  const nextDue = toDueHere({ ...due, time: due.time === '' ? null : due.time }, moment);
  const nextDueText = completionPhase === 'hidden' ? null : toNextDueText({ due: nextDue, today });
  return {
    status: isMoving ? 'done' : state.status,
    completedDue: isMoving ? state.completedDue : null,
    isSlidingIn: completionPhase === 'moved',
    nextDueText,
  };
}
