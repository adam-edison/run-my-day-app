import {
  createTaskScreenActor,
  initialTaskScreen,
  type TaskScreenActor,
} from '@run-my-day/core/task-screen';
import { useEffect, useRef, useState } from 'react';

import { useAppClients } from '../app.context';

export function useTaskScreen() {
  const { taskApi } = useAppClients();
  const [state, setState] = useState(initialTaskScreen);
  const actor = useRef<TaskScreenActor | null>(null);

  useEffect(() => {
    const taskScreen = createTaskScreenActor({ taskApi, onChange: setState });
    actor.current = taskScreen;
    return () => {
      actor.current = null;
      taskScreen.stop();
    };
  }, [taskApi]);

  return {
    state,
    changeTitle: (title: string) => actor.current?.send({ type: 'titleChanged', title }),
    submitTask: () => actor.current?.send({ type: 'submitted' }),
    refreshTasks: () => actor.current?.send({ type: 'refreshed' }),
  };
}
