import { type Label, toLabelTaskCounts } from '@run-my-day/core/label';
import { createLabelScreenMachine } from '@run-my-day/core/label-screen';
import { useMachine } from '@xstate/react';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { useAppClients } from '../../app.context';
import type { DeviceDataEvent } from '../../device-data/device-data-event.domain';
import type { LoadedLabels } from '../label.domain';

const changeEvents: DeviceDataEvent[] = ['copyReplaced', 'changeQueued'];

export function useLabels(): LoadedLabels {
  const { labelApi, deviceData } = useAppClients();
  const [machine] = useState(() => createLabelScreenMachine(labelApi));
  const [snapshot, send] = useMachine(machine);
  const refresh = useCallback(() => send({ type: 'refreshed' }), [send]);

  useEffect(
    () =>
      deviceData.subscribe(event => {
        if (changeEvents.includes(event)) {
          refresh();
        }
      }),
    [deviceData, refresh]
  );

  const { labels: loadedLabels, labelledTasks } = snapshot.context;
  const labels = useSameLabels(loadedLabels);
  const taskCounts = useMemo(
    () => toLabelTaskCounts(labels, labelledTasks),
    [labels, labelledTasks]
  );

  return { phase: snapshot.value, labels, labelledTasks, taskCounts, refresh };
}

function useSameLabels(labels: Label[]): Label[] {
  const text = JSON.stringify(labels);
  return useMemo<Label[]>(() => JSON.parse(text), [text]);
}
