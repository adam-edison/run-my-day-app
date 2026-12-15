import { toDueCalendarSettings } from '@run-my-day/core/due-dialog';
import {
  createTaskScreenMachine,
  type TaskScreenState,
  toShownTasks,
  toTaskListItems,
} from '@run-my-day/core/task-screen';
import { useMachine } from '@xstate/react';
import { router } from 'expo-router';
import { useCallback, useState } from 'react';

import { useAppClients } from '../../app.context';
import { useAddressKey } from '../../authentication/hooks/use-kept-input.hook';
import { useRefreshOnReturn } from '../../navigation/hooks/use-refresh-on-return.hook';
import { useNewTaskDraft } from './use-new-task-draft.hook';

export function useTaskScreen() {
  const keptInputKey = useAddressKey('task-draft');
  const [areDoneAndCanceledShown, setDoneAndCanceledShown] = useState(false);

  const { taskApi, dayAndTimeApi, deviceTimeZone, clock } = useAppClients();
  const [machine] = useState(() =>
    createTaskScreenMachine(taskApi, dayAndTimeApi, {
      clearDraft: () => newTask.clear(),
      openTask: (id: string) => router.navigate({ pathname: '/tasks/[id]', params: { id } }),
    })
  );
  const [snapshot, send] = useMachine(machine);
  const newTask = useNewTaskDraft(keptInputKey, 'ready', () => send({ type: 'draftChanged' }));
  const refresh = useCallback(() => send({ type: 'refreshed' }), [send]);
  useRefreshOnReturn(refresh);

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
    items: toShownTasks(items, areDoneAndCanceledShown),
    areDoneAndCanceledShown,
    submitTask(opensTask: boolean): void {
      send({ type: 'submitted', draft: newTask.draft, opensTask });
    },
    refreshTasks(): void {
      send({ type: 'refreshed' });
    },
    showDoneAndCanceled(isOn: boolean): void {
      setDoneAndCanceledShown(isOn);
    },
  };
}
