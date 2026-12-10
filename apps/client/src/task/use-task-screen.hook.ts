import {
  createTaskScreenActor,
  initialTaskScreen,
  type TaskScreenActor,
  type TaskScreenConnection,
} from '@run-my-day/core/task-screen';
import { useEffect, useRef, useState } from 'react';

import { apiClient } from '../api/api.client';
import { sendApiRequest } from '../api/api.request';

const connection: TaskScreenConnection = {
  listTasks: signal =>
    sendApiRequest(signal, requestSignal => apiClient.tasks.list({}, { signal: requestSignal })),
  createTask: (request, signal) =>
    sendApiRequest(signal, requestSignal =>
      apiClient.tasks.create(request, { signal: requestSignal })
    ),
};

export function useTaskScreen() {
  const [state, setState] = useState(initialTaskScreen);
  const actor = useRef<TaskScreenActor | null>(null);

  useEffect(() => {
    const taskScreen = createTaskScreenActor({ connection, onChange: setState });
    actor.current = taskScreen;
    return () => {
      actor.current = null;
      taskScreen.stop();
    };
  }, []);

  return {
    state,
    changeTitle: (title: string) => actor.current?.send({ type: 'titleChanged', title }),
    submitTask: () => actor.current?.send({ type: 'submitted' }),
    refreshTasks: () => actor.current?.send({ type: 'refreshed' }),
  };
}
