import { toDayAndTimeHistory } from '@run-my-day/core/day-and-time';
import { toDueCalendarSettings } from '@run-my-day/core/due-dialog';
import { dueDraftSchema, type Task } from '@run-my-day/core/task';
import {
  createTaskMenuMachine,
  hasRedo,
  hasUndo,
  type TaskMenuChange,
  toPickedDateChange,
  toTaskMenuChoices,
} from '@run-my-day/core/task-menu';
import {
  type StepPart,
  type StepSplitError,
  toDueDraft,
  toStepSplitErrors,
  toTaskDraft,
} from '@run-my-day/core/task-editor';
import type { TaskListPage } from '@run-my-day/core/task-screen';
import { useMachine } from '@xstate/react';
import { useState } from 'react';

import { useAppClients } from '../../app.context';
import { useDueDialog } from './use-due-dialog.hook';

const closedTask = { title: '', status: 'archived' as const, due: null, repeat: null };

export function useTaskMenu(page: TaskListPage | null, refreshTasks: () => void) {
  const { taskApi, deviceTimeZone, clock, ids } = useAppClients();
  const [machine] = useState(() =>
    createTaskMenuMachine(taskApi, { createId: () => ids.createId(), refreshTasks })
  );
  const [snapshot, send] = useMachine(machine);
  const { task, notice } = snapshot.context;
  const isIdle = snapshot.matches({ change: 'idle' }) || snapshot.matches({ change: 'noticed' });
  const shownTask = task ?? closedTask;
  const dayAndTimeHistory = page?.dayAndTimeHistory ?? [];
  const timeZone = deviceTimeZone.readTimeZone();
  const now = clock.now().toISOString();
  const history = toDayAndTimeHistory(dayAndTimeHistory, timeZone);
  const calendarSettings = toDueCalendarSettings({
    dayAndTimeHistory,
    deviceTimeZone: timeZone,
    now,
  });
  const dueDialog = useDueDialog({
    due: toDueDraft(shownTask.due),
    repeat: shownTask.repeat,
    calendarSettings,
    onChangeDue: (draft, _timing, repeat) => {
      const due = dueDraftSchema.parse(draft);
      send({ type: 'changeChosen', change: toPickedDateChange(shownTask, { due, repeat }) });
    },
  });

  const undoControls = {
    canUndo: isIdle && hasUndo(snapshot),
    canRedo: isIdle && hasRedo(snapshot),
    onUndo: () => send({ type: 'undoPressed' }),
    onRedo: () => send({ type: 'redoPressed' }),
  };

  return {
    open: (held: Task) => send({ type: 'opened', task: held }),
    splitStep(splitTask: Task, stepId: string, parts: StepPart[]): StepSplitError[] {
      const draft = toTaskDraft(splitTask);
      const errors = toStepSplitErrors(draft, { key: stepId, parts, toKey: () => ids.createId() });

      if (errors.length === 0) {
        send({ type: 'splitChosen', task: splitTask, split: { type: 'split', stepId, parts } });
      }

      return errors;
    },
    forgetChanges: () => send({ type: 'pageLeft' }),
    menuProps: {
      title: shownTask.title,
      isOpen: snapshot.matches({ menu: 'open' }),
      choices: toTaskMenuChoices(shownTask, { history, now }),
      onChoose: (change: TaskMenuChange) => send({ type: 'changeChosen', change }),
      onPickDate: () => {
        send({ type: 'closed' });
        dueDialog.open();
      },
      onClose: () => send({ type: 'closed' }),
    },
    toastProps: {
      notice,
      calendarSettings,
      undoControls,
      onClose: () => send({ type: 'noticeClosed' }),
    },
    undoControls,
    dueDialogProps: dueDialog.isOpen ? dueDialog.dialogProps : null,
  };
}
