import { createTaskScreenMachine } from '@run-my-day/core/task-screen';
import { useMachine } from '@xstate/react';
import { useState } from 'react';

import { useAppClients } from '../../app.context';

export function useTaskScreen() {
  const { taskApi } = useAppClients();
  const [machine] = useState(() => createTaskScreenMachine(taskApi));
  const [snapshot, send] = useMachine(machine);

  const state = { phase: snapshot.value, ...snapshot.context };

  return {
    state,
    changeTitle(title: string): void {
      send({ type: 'titleChanged', title });
    },
    submitTask(): void {
      send({ type: 'submitted' });
    },
    refreshTasks(): void {
      send({ type: 'refreshed' });
    },
  };
}
