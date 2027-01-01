import { toSpeechTexts } from '@run-my-day/core/announcement';
import { listPausedRunStates, toRoutineRunState } from '@run-my-day/core/routine-run';
import { useSelector } from '@xstate/react';
import { useCallback, useMemo } from 'react';

import { useAppClients } from '../../app.context';
import type { DeviceDataEvent } from '../../device-data/device-data-event.domain';
import { useDeviceRead } from '../../device-data/hooks/use-device-read.hook';
import { useRunListActor } from '../../routine-run/hooks/use-routine-run.hook';
import { useDayTexts } from './use-day-texts.hook';

const changeEvents: DeviceDataEvent[] = ['copyReplaced', 'changeQueued'];

export function useSpeechTexts(isShown: boolean): string[] | null {
  const { speechTextApi } = useAppClients();
  const runList = useRunListActor();
  const snapshot = useSelector(runList, current => current);
  const dayTexts = useDayTexts(runList);
  const read = useCallback(
    (signal: AbortSignal, changedTaskId?: string) =>
      speechTextApi.listRunnableTexts(signal, changedTaskId),
    [speechTextApi]
  );
  const runnableTexts = useDeviceRead({ read, changeEvents, isShown });
  const text = useMemo(() => {
    if (runnableTexts === null || dayTexts === null) {
      return JSON.stringify(null);
    }

    const run = toRoutineRunState(snapshot);
    const pausedRuns = listPausedRunStates(snapshot);
    const texts = toSpeechTexts({ run, pausedRuns, dayTexts, runnableTexts });
    return JSON.stringify(texts);
  }, [snapshot, dayTexts, runnableTexts]);
  return useMemo<string[] | null>(() => JSON.parse(text), [text]);
}
