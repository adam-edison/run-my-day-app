import { toDueCalendarSettings } from '@run-my-day/core/due-dialog';
import {
  createTaskScreenMachine,
  type TaskScreenState,
  toShownTasks,
  toTaskListItems,
} from '@run-my-day/core/task-screen';
import type { Task } from '@run-my-day/core/task';
import { useMachine } from '@xstate/react';
import { useCallback, useState } from 'react';

import { useAppClients } from '../../app.context';
import { useAddressKey } from '../../authentication/hooks/use-kept-input.hook';
import { useMinuteRender } from '../../clock/hooks/use-minute-render.hook';
import { useRefreshOnCapture } from '../../navigation/hooks/use-refresh-on-capture.hook';
import { useRefreshOnReturn } from '../../navigation/hooks/use-refresh-on-return.hook';
import { useNewTaskDraft } from './use-new-task-draft.hook';

export function useTaskScreen() {
  const keptInputKey = useAddressKey('task-draft');
  const [areDoneAndCanceledShown, setDoneAndCanceledShown] = useState(false);

  const { taskApi, dayAndTimeApi, deviceTimeZone, clock, ids } = useAppClients();
  useMinuteRender(clock);
  const [machine] = useState(() =>
    createTaskScreenMachine(taskApi, dayAndTimeApi, {
      clearDraft: () => newTask.clear(),
    })
  );
  const [snapshot, send] = useMachine(machine);
  const newTask = useNewTaskDraft(keptInputKey, () => send({ type: 'draftChanged' }));
  const refresh = useCallback(() => send({ type: 'refreshed' }), [send]);
  useRefreshOnReturn(refresh);
  useRefreshOnCapture(refresh);

  const { tasks, dayAndTimeHistory, titleError, dueError, saveRejection } = snapshot.context;
  const state: TaskScreenState = {
    phase: snapshot.value,
    tasks,
    dayAndTimeHistory,
    draft: newTask.draft,
    titleError,
    dueError,
    saveRejection,
  };
  const now = clock.now().toISOString();
  const timeZone = deviceTimeZone.readTimeZone();
  const items = toTaskListItems({ tasks, dayAndTimeHistory, deviceTimeZone: timeZone, now });

  return {
    state,
    newTask,
    calendarSettings: toDueCalendarSettings({ dayAndTimeHistory, deviceTimeZone: timeZone, now }),
    allItems: items,
    items: toShownTasks(items, areDoneAndCanceledShown),
    areDoneAndCanceledShown,
    submitTask(): void {
      send({ type: 'submitted', draft: newTask.submit(), operationId: ids.createId() });
    },
    refreshTasks(): void {
      send({ type: 'refreshed' });
    },
    recordReviewedTask(task: Task): void {
      send({ type: 'taskReviewed', task });
    },
    removeTask(id: string): void {
      send({ type: 'taskGone', id });
    },
    showDoneAndCanceled(isOn: boolean): void {
      setDoneAndCanceledShown(isOn);
    },
  };
}
