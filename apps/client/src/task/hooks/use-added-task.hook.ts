import { toNewTaskPlace } from '@run-my-day/core/task-view-picker';
import { useEffect, useRef } from 'react';

import { useAppClients } from '../../app.context';
import { useAddedItemId } from '../../navigation/hooks/use-added-item-id.hook';
import type { AddedTaskInput } from '../added-task.domain';

export function useAddedTask(input: AddedTaskInput): string | null {
  const { query, send, actorRef, revealRow } = input;
  const { taskListApi } = useAppClients();
  const addedId = useAddedItemId('task');
  const placedId = useRef<string | null>(null);

  useEffect(() => {
    if (addedId === null || placedId.current === addedId) {
      return;
    }

    if (query.search !== '') {
      send({ type: 'searched', search: '' });
      return;
    }

    const controller = new AbortController();
    const { signal } = controller;
    void taskListApi
      .listPlacedTasks(query, signal)
      .then(placedTasks => {
        if (signal.aborted) {
          return;
        }

        const { context } = actorRef.getSnapshot();
        const place = toNewTaskPlace({ context, placedTasks, taskId: addedId });

        if (place.type === 'allTasks') {
          send({ type: 'viewChosen', id: null });
          return;
        }

        placedId.current = addedId;

        if (place.type === 'openList') {
          revealRow(place.index);
        }
      })
      .catch(() => undefined);

    return () => controller.abort();
  }, [addedId, query, taskListApi, send, actorRef, revealRow]);

  return addedId;
}
