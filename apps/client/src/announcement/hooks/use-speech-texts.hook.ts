import { toSpeechTexts } from '@run-my-day/core/announcement';
import { useEffect, useMemo, useState } from 'react';

import { useAppClients } from '../../app.context';
import type { DeviceDataEvent } from '../../device-data/device-data-event.domain';
import { useSignedInUserId } from '../../device-data/hooks/use-signed-in-user-id.hook';
import { useCurrentRunState } from '../../routine-run/hooks/use-routine-run.hook';
import type { SpeechTextApiInterface } from '../announcement.domain';

const changeEvents: DeviceDataEvent[] = ['copyReplaced', 'changeQueued'];

export function useSpeechTexts(isShown: boolean): string[] | null {
  const run = useCurrentRunState();
  const runnableTexts = useRunnableTexts(isShown);
  const text = useMemo(
    () => JSON.stringify(runnableTexts === null ? null : toSpeechTexts(run, runnableTexts)),
    [run, runnableTexts]
  );
  return useMemo<string[] | null>(() => JSON.parse(text), [text]);
}

function useRunnableTexts(isShown: boolean): string[] | null {
  const { speechTextApi, deviceData } = useAppClients();
  const userId = useSignedInUserId();
  const [texts, setTexts] = useState<string[] | null>(null);

  useEffect(() => {
    if (!isShown || userId === null) {
      return;
    }

    const controller = new AbortController();
    const readTexts = createTextReader(speechTextApi, controller.signal, setTexts);
    const stopListening = deviceData.subscribe((event, changedTaskId) => {
      if (changeEvents.includes(event)) {
        void readTexts(changedTaskId);
      }
    });
    void readTexts();

    return () => {
      controller.abort();
      stopListening();
      setTexts(null);
    };
  }, [isShown, userId, speechTextApi, deviceData]);

  return texts;
}

function createTextReader(
  speechTextApi: SpeechTextApiInterface,
  signal: AbortSignal,
  setTexts: (texts: string[]) => void
): (changedTaskId?: string) => Promise<void> {
  let latestRead = 0;

  return async changedTaskId => {
    latestRead += 1;
    const read = latestRead;

    try {
      const texts = await speechTextApi.listRunnableTexts(signal, changedTaskId);

      if (!signal.aborted && read === latestRead) {
        setTexts(texts);
      }
    } catch {
      return;
    }
  };
}
