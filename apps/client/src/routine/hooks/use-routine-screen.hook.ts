import {
  createRoutineScreenMachine,
  type RoutineScreenState,
} from '@run-my-day/core/routine-screen';
import { useMachine } from '@xstate/react';
import { useCallback, useState } from 'react';

import { useAppClients } from '../../app.context';
import { useRefreshOnCapture } from '../../navigation/hooks/use-refresh-on-capture.hook';
import { useRefreshOnReturn } from '../../navigation/hooks/use-refresh-on-return.hook';

export function useRoutineScreen() {
  const { routineApi } = useAppClients();
  const [machine] = useState(() => createRoutineScreenMachine(routineApi));
  const [snapshot, send] = useMachine(machine);
  const refreshRoutines = useCallback(() => send({ type: 'refreshed' }), [send]);
  useRefreshOnReturn(refreshRoutines);
  useRefreshOnCapture(refreshRoutines);
  const state: RoutineScreenState = { phase: snapshot.value, routines: snapshot.context.routines };

  return { state, refreshRoutines };
}
