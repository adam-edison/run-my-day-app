import {
  createTaskScreenMachine,
  type TaskScreenState,
  toShownTasks,
} from '@run-my-day/core/task-screen';
import { useMachine } from '@xstate/react';
import { useState } from 'react';

import { useAppClients } from '../../app.context';
import { useRefreshOnReturn } from '../../layout/hooks/use-refresh-on-return.hook';

export function useTaskScreen() {
  const [title, setTitle] = useState('');
  const [areDoneAndCanceledShown, setDoneAndCanceledShown] = useState(false);

  const { taskApi } = useAppClients();
  const [machine] = useState(() =>
    createTaskScreenMachine(taskApi, { clearTitle: () => setTitle('') })
  );
  const [snapshot, send, actor] = useMachine(machine);
  const refresh = useRefreshOnReturn(send);

  const { items: tasks, textError: titleError, saveRejection } = snapshot.context;
  const state: TaskScreenState = { phase: snapshot.value, tasks, title, titleError, saveRejection };

  return {
    state,
    shownTasks: toShownTasks(tasks, areDoneAndCanceledShown),
    areDoneAndCanceledShown,
    changeTitle(value: string): void {
      const current = actor.getSnapshot();

      if (current.value === 'ready') {
        setTitle(value);
        send({ type: 'textChanged' });
      }
    },
    submitTask(): void {
      send({ type: 'submitted', text: title });
    },
    refreshTasks(): void {
      refresh();
    },
    showDoneAndCanceled(isOn: boolean): void {
      setDoneAndCanceledShown(isOn);
    },
  };
}
