import {
  type RoutineRunActor,
  type RoutineRunEvent,
  toRoutineRunState,
} from '@run-my-day/core/routine-run';
import { useSelector } from '@xstate/react';
import { useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { useAppClients } from '../../app.context';
import { RoutineRunContext, RunPageContext, RunScreenOnContext } from '../routine-run.context';
import type { RunPage, RunScreenOn } from '../routine-run.domain';
import { useRefusedRunSteps } from './use-refused-run-steps.hook';
import { useRunTicker } from './use-run-ticker.hook';

export function useRunPages(): RunPage {
  const { state, now, isGoing, send } = useRunningRoutine(true);
  const { screenOn, setIsRunPageShown } = useRunScreenOn();
  const stepIds = useMemo(() => state.steps.map(step => step.stepId), [state.steps]);
  useRefusedRunSteps(stepIds, send);

  useEffect(() => {
    setIsRunPageShown(true);
    return () => setIsRunPageShown(false);
  }, [setIsRunPageShown]);

  return { state, now, screenOn, isGoing, send };
}

export function useRunScreenOn(): RunScreenOn {
  const screenOn = useContext(RunScreenOnContext);

  if (screenOn === null) {
    throw new Error('RunScreenOnContext provider is missing');
  }

  return screenOn;
}

export function useRunPage(): RunPage {
  const page = useContext(RunPageContext);

  if (page === null) {
    throw new Error('RunPageContext provider is missing');
  }

  return page;
}

export function useRunStart(): (routineId: string) => void {
  const actor = useRoutineRunActorRef();
  const { ids } = useAppClients();
  return routineId => actor.send({ type: 'runRequested', routineId, runId: ids.createId() });
}

export function useRunRequest(id: string, { state, send }: RunPage): void {
  const { ids } = useAppClients();
  const isOver = state.phase === 'complete' || state.phase === 'stopped';
  const [showsItsEnd] = useState(isOver && state.routineId === id);

  useEffect(() => {
    if (!showsItsEnd) {
      send({ type: 'runRequested', routineId: id, runId: ids.createId() });
    }
  }, [send, id, ids, showsItsEnd]);
}

export function useRunningRoutine(isShown: boolean) {
  const actor = useRoutineRunActorRef();
  const state = useRunningRoutineState(actor);
  const send = useCallback((event: RoutineRunEvent) => actor.send(event), [actor]);
  const isGoing = state.phase === 'running' || state.phase === 'paused';
  const now = useRunTicker(isShown && isGoing);
  return { state, now, isGoing, send };
}

function useRunningRoutineState(actor: RoutineRunActor) {
  const snapshot = useSelector(actor, current => current);
  return useMemo(() => toRoutineRunState(snapshot), [snapshot]);
}

function useRoutineRunActorRef(): RoutineRunActor {
  const actor = useContext(RoutineRunContext);

  if (actor === null) {
    throw new Error('RoutineRunContext provider is missing');
  }

  return actor;
}
