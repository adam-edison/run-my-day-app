import {
  createTaskScreenMachine,
  type TaskScreenState,
  toShownTasks,
  toTaskListItems,
} from '@run-my-day/core/task-screen';
import { useMachine } from '@xstate/react';
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { useAppClients } from '../../app.context';

export function useTaskScreen() {
  const [title, setTitle] = useState('');
  const [areDoneAndCanceledShown, setDoneAndCanceledShown] = useState(false);

  const { taskApi, dayAndTimeApi, deviceTimeZone, clock } = useAppClients();
  const [machine] = useState(() =>
    createTaskScreenMachine(
      { taskApi, dayAndTimeApi, deviceTimeZone: deviceTimeZone.readTimeZone() },
      { clearTitle: () => setTitle('') }
    )
  );
  const [snapshot, send, actor] = useMachine(machine);
  const hasFocused = useRef(false);

  const refreshOnReturn = useCallback(() => {
    if (hasFocused.current) {
      send({ type: 'refreshed' });
    }
    hasFocused.current = true;
  }, [send]);
  useFocusEffect(refreshOnReturn);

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
