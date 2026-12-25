import {
  createTaskScreenMachine,
  type TaskScreenState,
  toShownTasks,
  toTaskListItems,
} from '@run-my-day/core/task-screen';
import { useMachine } from '@xstate/react';
import { useCallback, useState } from 'react';

import { useAppClients } from '../../app.context';
import { useMinuteRender } from '../../clock/hooks/use-minute-render.hook';
import { useRefreshOnCapture } from '../../navigation/hooks/use-refresh-on-capture.hook';
import { useRefreshOnReturn } from '../../navigation/hooks/use-refresh-on-return.hook';

export function useTaskScreen() {
  const [areDoneAndCanceledShown, setDoneAndCanceledShown] = useState(false);
  const { taskApi, dayAndTimeApi, deviceTimeZone, clock } = useAppClients();
  useMinuteRender(clock);
  const [machine] = useState(() => createTaskScreenMachine(taskApi, dayAndTimeApi));
  const [snapshot, send] = useMachine(machine);
  const refreshTasks = useCallback(() => send({ type: 'refreshed' }), [send]);
  useRefreshOnReturn(refreshTasks);
  useRefreshOnCapture(refreshTasks);

  const { tasks, dayAndTimeHistory } = snapshot.context;
  const state: TaskScreenState = { phase: snapshot.value, tasks, dayAndTimeHistory };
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
    refreshTasks,
    showDoneAndCanceled: setDoneAndCanceledShown,
  };
}
