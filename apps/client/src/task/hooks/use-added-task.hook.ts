import { useEffect, useRef } from 'react';

import { useAppClients } from '../../app.context';
import { useAddedItemId } from '../../navigation/hooks/use-added-item-id.hook';
import type { AddedTaskInput } from '../added-task.domain';
import { revealAddedTask } from '../added-task.helpers';

export function useAddedTask(input: AddedTaskInput): string | null {
  const { taskListApi } = useAppClients();
  const addedId = useAddedItemId('task');
  const latest = useRef(input);

  useEffect(() => {
    latest.current = input;
  });

  useEffect(() => {
    if (addedId === null) {
      return;
    }

    const controller = new AbortController();
    const { signal } = controller;
    const { current } = latest;
    current.send({ type: 'searched', search: '' });
    void revealAddedTask({ ...current, taskListApi, addedId, signal }).catch(() => undefined);

    return () => controller.abort();
  }, [addedId, taskListApi]);

  return addedId;
}
