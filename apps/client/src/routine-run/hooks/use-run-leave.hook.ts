import type { RunSource } from '@run-my-day/core/routine-run';
import { router, useNavigation } from 'expo-router';

import { toStartPath } from '../run-paths';

export function useRunLeave(source: RunSource): () => void {
  const navigation = useNavigation();

  return () => {
    const pages = navigation.getParent()?.getState()?.routes ?? [];
    const params: Record<string, unknown>[] = pages.map(page => ({ ...page.params }));
    const start = params.find(({ id, trail }) => id === source.id && typeof trail === 'string');
    const path =
      source.type === 'task' && typeof start?.trail === 'string'
        ? { pathname: '/tasks/[id]' as const, params: { id: source.id, trail: start.trail } }
        : toStartPath(source);
    router.dismissTo(path);
  };
}
