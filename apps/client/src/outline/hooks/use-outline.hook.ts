import { toRoutineOutline, toTaskOutline } from '@run-my-day/core/routine';
import { useCallback, useEffect, useState } from 'react';

import { useAppClients } from '../../app.context';
import type { OutlineLocation, OutlineStatus } from '../outline.domain';

export function useOutline(location: OutlineLocation | null, isOpen: boolean, isWaiting: boolean) {
  const { routineApi, taskApi } = useAppClients();
  const [status, setStatus] = useState<OutlineStatus>({ phase: 'loading' });
  const [request, setRequest] = useState(0);

  const load = useCallback(() => {
    setRequest(value => value + 1);
  }, []);

  useEffect(() => {
    if (!isOpen || location === null) {
      return;
    }
    const controller = new AbortController();
    setStatus({ phase: 'loading' });
    if (isWaiting) {
      return;
    }

    const isTaskRoot = location.trail.length === 0 && location.place.kind === 'task';
    const promise = isTaskRoot
      ? taskApi.getTask({ id: location.place.id }, controller.signal).then(result => {
          if (result.type !== 'loaded') {
            return null;
          }
          return toTaskOutline(result.task, location.place);
        })
      : routineApi.getRoutine({ id: location.rootId }, controller.signal).then(result => {
          if (result.type !== 'loaded') {
            return null;
          }
          return toRoutineOutline(result.routine, location.place);
        });
    promise.then(
      lines => {
        if (controller.signal.aborted) {
          return;
        }
        setStatus(lines === null ? { phase: 'failed' } : { phase: 'ready', lines });
      },
      error => {
        if (controller.signal.aborted) {
          return;
        }
        if (error instanceof Error && error.name === 'AbortError') {
          return;
        }
        setStatus({ phase: 'failed' });
      }
    );
    return () => controller.abort();
  }, [isOpen, isWaiting, location, request, routineApi, taskApi]);

  return { status, load };
}
