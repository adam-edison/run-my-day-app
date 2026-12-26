import {
  type RoutineRunActor,
  type RoutineRunEvent,
  toRoutineRunState,
} from '@run-my-day/core/routine-run';
import { useSelector } from '@xstate/react';
import { useCallback, useContext, useEffect, useMemo } from 'react';

import { useAppClients } from '../../app.context';
import { useKeptScreenOn } from '../../screen-wake-lock/hooks/use-kept-screen-on.hook';
import { RoutineRunContext } from '../routine-run.context';
import { useRefusedRunSteps } from './use-refused-run-steps.hook';
import { useRunTicker } from './use-run-ticker.hook';

export function useRoutineRun(id: string) {
  const { ids } = useAppClients();
  const actor = useRoutineRunActorRef();
  const state = useRunningRoutineState(actor);
  const send = useCallback((event: RoutineRunEvent) => actor.send(event), [actor]);
  const stepIds = useMemo(() => state.steps.map(step => step.stepId), [state.steps]);
  useRefusedRunSteps(stepIds, send);
  const isRunning = state.phase === 'running';
  const now = useRunTicker(isRunning || state.phase === 'paused');
  const screenOn = useKeptScreenOn(isRunning);

  useEffect(() => {
    send({ type: 'runRequested', routineId: id, runId: ids.createId() });
  }, [send, id, ids]);

  return {
    state,
    now,
    screenOn,
    confirmDone(): void {
      send({ type: 'doneConfirmed' });
    },
    pause(): void {
      send({ type: 'paused' });
    },
    resume(): void {
      send({ type: 'resumed' });
    },
    stop(): void {
      send({ type: 'stopConfirmed' });
    },
    retry(): void {
      send({ type: 'retried' });
    },
  };
}

export function useRunningRoutine(isShown: boolean) {
  const actor = useRoutineRunActorRef();
  const state = useRunningRoutineState(actor);
  const isGoing = state.phase === 'running' || state.phase === 'paused';
  const now = useRunTicker(isShown && isGoing);
  const resume = useCallback(() => actor.send({ type: 'resumed' }), [actor]);
  return { state, now, isGoing, resume };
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
