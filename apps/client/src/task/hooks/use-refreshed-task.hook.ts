import type { Task } from '@run-my-day/core/task';
import { useEffect } from 'react';

import { useAppClients } from '../../app.context';
import type { RefreshedTaskRead } from '../task-refresh.domain';

export function useRefreshedTask(
  id: string,
  isOpen: boolean,
  onRefresh: (task: Task) => void
): void {
  const { taskApi, deviceData } = useAppClients();

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const controller = new AbortController();
    const read = { taskApi, id, signal: controller.signal, onRefresh };
    const stop = deviceData.subscribe(event => {
      if (event === 'copyReplaced' || event === 'changeQueued') {
        void sendRefreshedTask(read);
      }
    });

    return () => {
      controller.abort();
      stop();
    };
  }, [taskApi, deviceData, id, isOpen, onRefresh]);
}

async function sendRefreshedTask({ taskApi, id, signal, onRefresh }: RefreshedTaskRead) {
  const result = await taskApi.getTask({ id }, signal);

  if (result.type === 'loaded' && !signal.aborted) {
    onRefresh(result.task);
  }
}
