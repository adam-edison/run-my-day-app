import type { TaskTitle } from '@run-my-day/core/task-screen';
import { useEffect, useState } from 'react';

import { useAppClients } from '../../app.context';

export function useTaskTitles(): TaskTitle[] {
  const { taskListApi } = useAppClients();
  const [titles, setTitles] = useState<TaskTitle[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    void taskListApi
      .listTaskTitles(controller.signal)
      .then(setTitles)
      .catch(() => undefined);
    return () => controller.abort();
  }, [taskListApi]);

  return titles;
}
