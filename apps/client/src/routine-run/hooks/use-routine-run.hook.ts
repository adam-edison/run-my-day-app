import {
  isGoingPhase,
  type RunListActor,
  type RunListEvent,
  toBackgroundSteps,
  toRoutineRunState,
  toRunListState,
  type WaitingRun,
} from '@run-my-day/core/routine-run';
import { useSelector } from '@xstate/react';
import { useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { useAppClients } from '../../app.context';
import { useKeptScreenOn } from '../../screen-wake-lock/hooks/use-kept-screen-on.hook';
import { RoutineRunContext, RunPageContext } from '../routine-run.context';
import type { RunPage } from '../routine-run.domain';
import { useRefusedRunSteps } from './use-refused-run-steps.hook';
import { useRunTicker } from './use-run-ticker.hook';

export function useRunPages(): RunPage {
  const actor = useRoutineRunActorRef();
  const state = useRunningRoutineState(actor);
  const send = useCallback((event: RunListEvent) => actor.send(event), [actor]);
  const { waitingRuns } = useRunList(actor);
  useRefusedRunSteps(send);
  const isGoing = isGoingPhase(state.phase);
  const now = useRunTicker(isGoing);
  const screenOn = useKeptScreenOn(isGoing);
  return { state, waitingRuns, now, screenOn, isGoing, send };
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
  return useCallback(
    (routineId: string) => actor.send({ type: 'runRequested', routineId, runId: ids.createId() }),
    [actor, ids]
  );
}

export function useRunRequest(id: string, { state, send }: RunPage): void {
  const { ids } = useAppClients();
  const isOver = state.phase === 'complete' || state.phase === 'stopped';
  const [showsItsEnd] = useState(isOver && state.routineId === id);

  useEffect(() => {
    if (!showsItsEnd) {
      send({ type: 'runOpened', routineId: id, runId: ids.createId() });
    }
  }, [send, id, ids, showsItsEnd]);
}

export function useRunningRoutine(isShown: boolean) {
  const actor = useRoutineRunActorRef();
  const state = useRunningRoutineState(actor);
  const isGoing = isGoingPhase(state.phase);
  const now = useRunTicker(isShown && isGoing);
  return { state, now, isGoing };
}

export function useBackgroundSteps() {
  const actor = useRoutineRunActorRef();
  const state = useRunningRoutineState(actor);
  const steps = toBackgroundSteps(state);
  const now = useRunTicker(steps.length > 0);
  const onExtend = useCallback(
    (id: string, addedSeconds: number) =>
      actor.send({ type: 'backgroundExtended', id, addedSeconds }),
    [actor]
  );
  return { steps, now, onExtend };
}

export function useWaitingRuns(): WaitingRun[] {
  const actor = useRoutineRunActorRef();
  const { waitingRuns } = useRunList(actor);
  return waitingRuns;
}

export function useRunMessage() {
  const actor = useRoutineRunActorRef();
  const { message } = useRunList(actor);
  return { message, onClose: () => actor.send({ type: 'messageClosed' }) };
}

function useRunList(actor: RunListActor) {
  const snapshot = useSelector(actor, current => current);
  return useMemo(() => toRunListState(snapshot), [snapshot]);
}

function useRunningRoutineState(actor: RunListActor) {
  const snapshot = useSelector(actor, current => current);
  return useMemo(() => toRoutineRunState(snapshot), [snapshot]);
}

function useRoutineRunActorRef(): RunListActor {
  const actor = useContext(RoutineRunContext);

  if (actor === null) {
    throw new Error('RoutineRunContext provider is missing');
  }

  return actor;
}
