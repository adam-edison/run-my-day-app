import { createTaskScreenStore } from '@run-my-day/core/task-screen';
import { useMemo, useSyncExternalStore } from 'react';

import { useAppClients } from '../../app.context';

export function useTaskScreen() {
  const { taskApi } = useAppClients();
  const store = useMemo(
    () =>
      createTaskScreenStore({
        loadTasks: signal => taskApi.listTasks(signal),
        createTask: (request, signal) => taskApi.createTask(request, signal),
      }),
    [taskApi]
  );
  const state = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);

  return {
    state,
    changeTitle: (title: string) => store.send({ type: 'titleChanged', title }),
    submitTask: () => store.send({ type: 'submitted' }),
    refreshTasks: () => store.send({ type: 'refreshed' }),
  };
}
