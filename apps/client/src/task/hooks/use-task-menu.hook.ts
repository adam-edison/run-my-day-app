import { toDayAndTimeHistory } from '@run-my-day/core/day-and-time';
import { toDueCalendarSettings } from '@run-my-day/core/due-dialog';
import type { Task } from '@run-my-day/core/task';
import {
  createTaskMenuMachine,
  hasRedo,
  hasUndo,
  type TaskMenuChange,
  toPickedDateChange,
  toTaskMenuChoices,
} from '@run-my-day/core/task-menu';
import { toDueDraft } from '@run-my-day/core/task-editor';
import type { TaskListPage } from '@run-my-day/core/task-screen';
import { useMachine } from '@xstate/react';
import { useState } from 'react';

import { useAppClients } from '../../app.context';
import { toTaskMenuNoticeText } from '../task.messages';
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
    onChangeDue: ({ date, time, isOptional }, _timing, repeat) => {
      const due = date === '' ? null : { date, time: time === '' ? null : time, isOptional };
      send({ type: 'changeChosen', change: toPickedDateChange(shownTask, { due, repeat }) });
    },
  });

  return {
    open: (held: Task) => send({ type: 'opened', task: held }),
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
      message: notice === null ? null : toTaskMenuNoticeText(notice, calendarSettings.today),
      onClose: () => send({ type: 'noticeClosed' }),
    },
    undoControls: {
      canUndo: isIdle && hasUndo(snapshot),
      canRedo: isIdle && hasRedo(snapshot),
      onUndo: () => send({ type: 'undoPressed' }),
      onRedo: () => send({ type: 'redoPressed' }),
    },
    dueDialogProps: dueDialog.isOpen ? dueDialog.dialogProps : null,
  };
}
