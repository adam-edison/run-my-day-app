import { createTaskEditorMachine, type TaskEditorState } from '@run-my-day/core/task-editor';
import { useMachine } from '@xstate/react';
import { useEffect, useState } from 'react';

import { useAppClients } from '../../app.context';

export function useTaskEditor(id: string, onDone: () => void) {
  const [title, setTitle] = useState('');

  const { taskApi } = useAppClients();
  const [machine] = useState(() =>
    createTaskEditorMachine(taskApi, { fillTitle: setTitle }, { id })
  );
  const [snapshot, send, actor] = useMachine(machine);
  const phase = snapshot.value;
  const { titleError, rejection, unconfirmedChange } = snapshot.context;
  const state: TaskEditorState = { phase, title, titleError, rejection, unconfirmedChange };

  useEffect(() => {
    if (phase === 'done') {
      onDone();
    }
  }, [phase, onDone]);

  return {
    state,
    retryLoad(): void {
      send({ type: 'retried' });
    },
    changeTitle(value: string): void {
      const current = actor.getSnapshot();

      if (current.value === 'ready') {
        setTitle(value);
        send({ type: 'titleChanged' });
      }
    },
    saveTask(): void {
      send({ type: 'submitted', title });
    },
    requestDelete(): void {
      send({ type: 'deleteRequested' });
    },
    cancelDelete(): void {
      send({ type: 'deleteCanceled' });
    },
    confirmDelete(): void {
      send({ type: 'deleteConfirmed' });
    },
  };
}
