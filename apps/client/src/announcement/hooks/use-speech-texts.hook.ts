import { toSpeechTexts } from '@run-my-day/core/announcement';
import { useEffect, useMemo, useState } from 'react';

import { useAppClients } from '../../app.context';
import type { AppClients } from '../../app.domain';
import type { DeviceDataEvent } from '../../device-data/device-data.domain';
import { useSignedInUserId } from '../../device-data/hooks/use-signed-in-user-id.hook';
import { useCurrentRunState } from '../../routine-run/hooks/use-routine-run.hook';
import type { RunnableItems } from '../announcement.domain';

const changeEvents: DeviceDataEvent[] = ['copyReplaced', 'changeQueued'];

export function useSpeechTexts(isShown: boolean): string[] | null {
  const run = useCurrentRunState();
  const items = useRunnableItems(isShown);
  const text = useMemo(
    () => JSON.stringify(items === null ? null : toSpeechTexts({ run, ...items })),
    [run, items]
  );
  return useMemo<string[] | null>(() => JSON.parse(text), [text]);
}

function useRunnableItems(isShown: boolean): RunnableItems | null {
  const { routineApi, taskApi, deviceData } = useAppClients();
  const userId = useSignedInUserId();
  const [items, setItems] = useState<RunnableItems | null>(null);

  useEffect(() => {
    if (!isShown || userId === null) {
      return;
    }

    const controller = new AbortController();
    const readItems = createItemReader({ routineApi, taskApi }, controller.signal, setItems);
    const stopListening = deviceData.subscribe(event => {
      if (changeEvents.includes(event)) {
        void readItems();
      }
    });
    void readItems();

    return () => {
      controller.abort();
      stopListening();
      setItems(null);
    };
  }, [isShown, userId, routineApi, taskApi, deviceData]);

  return items;
}

function createItemReader(
  { routineApi, taskApi }: Pick<AppClients, 'routineApi' | 'taskApi'>,
  signal: AbortSignal,
  setItems: (items: RunnableItems) => void
): () => Promise<void> {
  let latestRead = 0;

  return async () => {
    latestRead += 1;
    const read = latestRead;

    try {
      const [routines, tasks] = await Promise.all([
        routineApi.listRoutines(signal),
        taskApi.listTasks(signal),
      ]);

      if (!signal.aborted && read === latestRead) {
        setItems({ routines, tasks });
      }
    } catch {
      return;
    }
  };
}
