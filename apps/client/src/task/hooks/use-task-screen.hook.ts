import {
  createTaskScreenMachine,
  type TaskScreenState,
  toShownTasks,
  toTaskListItems,
} from '@run-my-day/core/task-screen';
import { useMachine } from '@xstate/react';
import { useCallback, useState } from 'react';

import { useAppClients } from '../../app.context';
import {
  useAddressKey,
  useKeepOnExpiry,
  useKeptInput,
} from '../../authentication/hooks/use-kept-input.hook';
import { useRefreshOnReturn } from '../../navigation/hooks/use-refresh-on-return.hook';

export function useTaskScreen() {
  const keptInputKey = useAddressKey('task-title');
  const [title, setTitle] = useState(useKeptInput<string>(keptInputKey) ?? '');
  useKeepOnExpiry(keptInputKey, title || null);
  const [areDoneAndCanceledShown, setDoneAndCanceledShown] = useState(false);

  const { taskApi, dayAndTimeApi, deviceTimeZone, clock } = useAppClients();
  const [machine] = useState(() =>
    createTaskScreenMachine(taskApi, dayAndTimeApi, { clearTitle: () => setTitle('') })
  );
  const [snapshot, send, actor] = useMachine(machine);
  const refresh = useCallback(() => send({ type: 'refreshed' }), [send]);
  useRefreshOnReturn(refresh);

  const { tasks, dayAndTimeHistory, titleError, saveRejection } = snapshot.context;
  const state: TaskScreenState = {
    phase: snapshot.value,
    tasks,
    dayAndTimeHistory,
    title,
    titleError,
    saveRejection,
  };
  const items = toTaskListItems({
    tasks,
    dayAndTimeHistory,
    deviceTimeZone: deviceTimeZone.readTimeZone(),
    now: clock.now().toISOString(),
  });

  return {
    state,
    allItems: items,
    items: toShownTasks(items, areDoneAndCanceledShown),
    areDoneAndCanceledShown,
    changeTitle(value: string): void {
      const current = actor.getSnapshot();

      if (current.value === 'ready') {
        setTitle(value);
        send({ type: 'titleChanged' });
      }
    },
    submitTask(): void {
      send({ type: 'submitted', title });
    },
    refreshTasks(): void {
      send({ type: 'refreshed' });
    },
    showDoneAndCanceled(isOn: boolean): void {
      setDoneAndCanceledShown(isOn);
    },
  };
}
