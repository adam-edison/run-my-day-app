import {
  type RoutineRunActor,
  type RoutineRunEvent,
  toRoutineRunState,
} from '@run-my-day/core/routine-run';
import { useSelector } from '@xstate/react';
import { useCallback, useContext, useEffect, useMemo } from 'react';

import { useAppClients } from '../../app.context';
import { useKeptScreenOn } from '../../screen-wake-lock/hooks/use-kept-screen-on.hook';
import { RoutineRunContext, RunPageContext } from '../routine-run.context';
import type { RunPage } from '../routine-run.domain';
import { useRefusedRunSteps } from './use-refused-run-steps.hook';
import { useRunTicker } from './use-run-ticker.hook';

export function useRunPages(): RunPage {
  const actor = useRoutineRunActorRef();
  const state = useRunningRoutineState(actor);
  const send = useCallback((event: RoutineRunEvent) => actor.send(event), [actor]);
  const stepIds = useMemo(() => state.steps.map(step => step.stepId), [state.steps]);
  useRefusedRunSteps(stepIds, send);
  const isRunning = state.phase === 'running';
  const isGoing = isRunning || state.phase === 'paused';
  const now = useRunTicker(isGoing);
  const screenOn = useKeptScreenOn(isRunning);
  return { state, now, screenOn, isGoing, send };
}

export function useRunPage(): RunPage {
  const page = useContext(RunPageContext);

  if (page === null) {
    throw new Error('RunPageContext provider is missing');
  }

  return page;
}

export function useRunRequest(id: string, send: RunPage['send']): void {
  const { ids } = useAppClients();

  useEffect(() => {
    send({ type: 'runRequested', routineId: id, runId: ids.createId() });
  }, [send, id, ids]);
}

export function useRunningRoutine(isShown: boolean) {
  const actor = useRoutineRunActorRef();
  const state = useRunningRoutineState(actor);
  const isGoing = state.phase === 'running' || state.phase === 'paused';
  const now = useRunTicker(isShown && isGoing);
  return { state, now, isGoing };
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
