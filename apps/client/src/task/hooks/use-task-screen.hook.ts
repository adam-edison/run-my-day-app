import { createTaskScreenMachine, type TaskScreenState } from '@run-my-day/core/task-screen';
import { useMachine } from '@xstate/react';
import { useState } from 'react';

import { useAppClients } from '../../app.context';

export function useTaskScreen() {
  const [title, setTitle] = useState('');

  const { taskApi } = useAppClients();
  const [machine] = useState(() =>
    createTaskScreenMachine(taskApi, { clearTitle: () => setTitle('') })
  );
  const [snapshot, send, actor] = useMachine(machine);
  const { tasks, titleError, saveRejection } = snapshot.context;
  const state: TaskScreenState = { phase: snapshot.value, tasks, title, titleError, saveRejection };

  function changeTitle(value: string): void {
    const current = actor.getSnapshot();

    if (current.value === 'ready') {
      setTitle(value);
      send({ type: 'titleChanged' });
    }
  }

  function submitTask(): void {
    send({ type: 'submitted', title });
  }

  function refreshTasks(): void {
    send({ type: 'refreshed' });
  }

  return { state, changeTitle, submitTask, refreshTasks };
}
