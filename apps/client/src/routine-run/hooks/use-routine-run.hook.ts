import {
  listBlocksOnNow,
  type GoingRun,
  isGoingPhase,
  listGoingRuns,
  listGoingStepRuns,
  type RunListActor,
  type RunListEvent,
  type RunSource,
  type SleepPhase,
  toBackgroundSteps,
  toRoutineRunState,
  toRunListState,
  toSleepPhase,
} from '@run-my-day/core/routine-run';
import { useSelector } from '@xstate/react';
import { useFocusEffect } from 'expo-router';
import { useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { useAppClients } from '../../app.context';
import { useKeptScreenOn } from '../../screen-wake-lock/hooks/use-kept-screen-on.hook';
import { RoutineRunContext, RunPageContext } from '../routine-run.context';
import type { RunPage } from '../routine-run.domain';
import { useRefusedRunSteps } from './use-refused-run-steps.hook';
import { useRunTicker } from './use-run-ticker.hook';

export function useRunListActor(): RunListActor {
  const actor = useContext(RoutineRunContext);

  if (actor === null) {
    throw new Error('RoutineRunContext provider is missing');
  }

  return actor;
}

export function useRunPages(): RunPage {
  const actor = useRunListActor();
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

export function useRunStart(): (source: RunSource) => void {
  const actor = useRunListActor();
  const { ids } = useAppClients();
  return useCallback(
    (source: RunSource) => actor.send({ type: 'runRequested', source, runId: ids.createId() }),
    [actor, ids]
  );
}

export function useRunRequest(source: RunSource, { state, send }: RunPage): void {
  const { ids } = useAppClients();
  const [requested] = useState(source);
  const isOver = state.phase === 'complete' || state.phase === 'stopped';
  const [showsItsEnd] = useState(isOver && state.source.id === source.id);

  useEffect(() => {
    if (!showsItsEnd) {
      send({ type: 'runOpened', source: requested, runId: ids.createId() });
    }
  }, [send, requested, ids, showsItsEnd]);
}

export function useRunningRoutine(isShown: boolean) {
  const actor = useRunListActor();
  const state = useRunningRoutineState(actor);
  const isGoing = isGoingPhase(state.phase);
  const now = useRunTicker(isShown && isGoing);
  return { state, now, isGoing };
}

export function useBackgroundSteps() {
  const actor = useRunListActor();
  const state = useRunningRoutineState(actor);
  const steps = toBackgroundSteps(state);
  const now = useRunTicker(steps.length > 0);
  const send = useCallback((event: RunListEvent) => actor.send(event), [actor]);
  return { steps, now, send };
}

export function useGoingRuns(): GoingRun[] {
  const actor = useRunListActor();
  const snapshot = useSelector(actor, current => current);
  return useMemo(() => listGoingRuns(snapshot), [snapshot]);
}

export function useSleepPhase(): SleepPhase {
  const actor = useRunListActor();
  return useSelector(actor, toSleepPhase);
}

export function useGoingStepRuns() {
  const actor = useRunListActor();
  const snapshot = useSelector(actor, current => current);
  return useMemo(() => listGoingStepRuns(snapshot), [snapshot]);
}

export function useBlocksOnNow(now: string) {
  const actor = useRunListActor();
  const [snapshot, setSnapshot] = useState(() => actor.getSnapshot());
  const followRuns = useCallback(() => {
    const current = actor.getSnapshot();
    setSnapshot(current);
    const subscription = actor.subscribe(setSnapshot);
    return () => subscription.unsubscribe();
  }, [actor]);
  useFocusEffect(followRuns);
  return useMemo(() => {
    const moment = Date.parse(now);
    return listBlocksOnNow(snapshot, moment);
  }, [snapshot, now]);
}

export function useRunMessage() {
  const actor = useRunListActor();
  const { message } = useRunList(actor);
  return { message, onClose: () => actor.send({ type: 'messageClosed' }) };
}

export function useRunList(actor: RunListActor) {
  const snapshot = useSelector(actor, current => current);
  return useMemo(() => toRunListState(snapshot), [snapshot]);
}

export function useRunningRoutineState(actor: RunListActor) {
  const snapshot = useSelector(actor, current => current);
  return useMemo(() => toRoutineRunState(snapshot), [snapshot]);
}
