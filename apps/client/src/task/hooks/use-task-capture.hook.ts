import { createTaskCaptureMachine, type TaskCaptureState } from '@run-my-day/core/task-capture';
import { useMachine } from '@xstate/react';
import { router } from 'expo-router';
import { useState } from 'react';

import { useAppClients } from '../../app.context';
import { useKeepOnExpiry, useKeptInput } from '../../authentication/hooks/use-kept-input.hook';

const CAPTURE_TITLE_KEY = 'capture-title';

export function useTaskCapture(onClose: () => void) {
  const [title, setTitle] = useState(useKeptInput<string>(CAPTURE_TITLE_KEY) ?? '');
  useKeepOnExpiry(CAPTURE_TITLE_KEY, title || null);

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
