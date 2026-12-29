import type { Routine } from '@run-my-day/core/routine';
import { useEffect, useState } from 'react';

import { useAppClients } from '../../app.context';
import type { RoutinesWithView } from '../task-view.domain';

export function useRoutinesWithView(viewId: string | null): string[] {
  const { routineApi } = useAppClients();
  const [found, setFound] = useState<RoutinesWithView | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    if (viewId !== null) {
      void routineApi
        .listRoutines(signal)
        .then(routines => {
          if (!signal.aborted) {
            const holders = routines.filter(routine => hasView(routine, viewId));
            setFound({ viewId, names: holders.map(routine => routine.name) });
          }
        })
        .catch(() => undefined);
    }

    return () => controller.abort();
  }, [routineApi, viewId]);

  return found?.viewId === viewId ? found.names : [];
}

function hasView({ entries }: Routine, viewId: string): boolean {
  return entries.some(entry => 'view' in entry && entry.view.id === viewId);
}
