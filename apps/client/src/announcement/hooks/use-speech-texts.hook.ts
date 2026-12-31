import { toSpeechTexts } from '@run-my-day/core/announcement';
import { useCallback, useMemo } from 'react';

import { useAppClients } from '../../app.context';
import type { DeviceDataEvent } from '../../device-data/device-data-event.domain';
import { useDeviceRead } from '../../device-data/hooks/use-device-read.hook';
import {
  useCurrentRunState,
  useOtherRunStates,
} from '../../routine-run/hooks/use-routine-run.hook';
import { useDayTexts } from './use-day-texts.hook';

const changeEvents: DeviceDataEvent[] = ['copyReplaced', 'changeQueued'];

export function useSpeechTexts(isShown: boolean): string[] | null {
  const { speechTextApi } = useAppClients();
  const run = useCurrentRunState();
  const otherRuns = useOtherRunStates(run.runId);
  const dayTexts = useDayTexts(isShown);
  const read = useCallback(
    (signal: AbortSignal, changedTaskId?: string) =>
      speechTextApi.listRunnableTexts(signal, changedTaskId),
    [speechTextApi]
  );
  const runnableTexts = useDeviceRead({ read, changeEvents, isShown });
  const text = useMemo(() => {
    const texts =
      runnableTexts === null ? null : toSpeechTexts(run, { otherRuns, dayTexts, runnableTexts });
    return JSON.stringify(texts);
  }, [run, otherRuns, dayTexts, runnableTexts]);
  return useMemo<string[] | null>(() => JSON.parse(text), [text]);
}
