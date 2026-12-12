import { createTaskCaptureMachine, type TaskCaptureState } from '@run-my-day/core/task-capture';
import { useMachine } from '@xstate/react';
import { router } from 'expo-router';
import { useState } from 'react';

import { useAppClients } from '../../app.context';

export function useTaskCapture(onClose: () => void) {
  const [title, setTitle] = useState('');

  const { taskApi } = useAppClients();
  const [machine] = useState(() => createTaskCaptureMachine(taskApi, { closeCapture: onClose }));
  const [snapshot, send, actor] = useMachine(machine);

  const { titleError, saveRejection } = snapshot.context;
  const state: TaskCaptureState = { phase: snapshot.value, title, titleError, saveRejection };

  return {
    state,
    changeTitle(value: string): void {
      if (actor.getSnapshot().value === 'ready') {
        setTitle(value);
        send({ type: 'titleChanged' });
      }
    },
    submitTask(): void {
      send({ type: 'submitted', title });
    },
    openTasks(): void {
      onClose();
      router.navigate('/tasks');
    },
  };
}
