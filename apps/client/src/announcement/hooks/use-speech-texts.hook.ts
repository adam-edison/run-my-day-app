import { toSpeechTexts } from '@run-my-day/core/announcement';
import { useCallback, useMemo } from 'react';

import { useAppClients } from '../../app.context';
import type { DeviceDataEvent } from '../../device-data/device-data-event.domain';
import { useDeviceRead } from '../../device-data/hooks/use-device-read.hook';
import { useCurrentRunState } from '../../routine-run/hooks/use-routine-run.hook';

const changeEvents: DeviceDataEvent[] = ['copyReplaced', 'changeQueued'];

export function useSpeechTexts(isShown: boolean): string[] | null {
  const { speechTextApi } = useAppClients();
  const run = useCurrentRunState();
  const read = useCallback(
    (signal: AbortSignal, changedTaskId?: string) =>
      speechTextApi.listRunnableTexts(signal, changedTaskId),
    [speechTextApi]
  );
  const runnableTexts = useDeviceRead({ read, changeEvents, isShown });
  const text = useMemo(
    () => JSON.stringify(runnableTexts === null ? null : toSpeechTexts(run, runnableTexts)),
    [run, runnableTexts]
  );
  return useMemo<string[] | null>(() => JSON.parse(text), [text]);
}
