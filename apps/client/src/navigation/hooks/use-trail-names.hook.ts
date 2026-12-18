import { useEffect, useState } from 'react';

import { useAppClients } from '../../app.context';

export function useTrailNames(trail: string[]): ReadonlyMap<string, string> {
  const { routineApi } = useAppClients();
  const [names, setNames] = useState<ReadonlyMap<string, string>>(new Map());
  const isEmpty = trail.length === 0;

  useEffect(() => {
    if (isEmpty) {
      return;
    }

    const controller = new AbortController();
    routineApi.listRoutines(controller.signal).then(
      routines => {
        const entries = routines.map(routine => [routine.id, routine.name] as const);
        setNames(new Map(entries));
      },
      () => undefined
    );

    return () => controller.abort();
  }, [routineApi, isEmpty]);

  return names;
}
