import { createTaskScreenStore } from '@run-my-day/core/task-screen';
import { useMemo, useSyncExternalStore } from 'react';

import { useAppClients } from '../../app.context';

export function useTaskScreen() {
  const { taskApi } = useAppClients();
  const store = useMemo(() => createTaskScreenStore(taskApi), [taskApi]);
  const state = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);

  function changeTitle(title: string): void {
    store.send({ type: 'titleChanged', title });
  }

  function submitTask(): void {
    store.send({ type: 'submitted' });
  }

  function refreshTasks(): void {
    store.send({ type: 'refreshed' });
  }

  return { state, changeTitle, submitTask, refreshTasks };
}
