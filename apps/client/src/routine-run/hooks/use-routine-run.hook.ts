import { createRoutineRunMachine, toRoutineRunState } from '@run-my-day/core/routine-run';
import { useMachine } from '@xstate/react';
import { useEffect, useMemo, useState } from 'react';

import { useAppClients } from '../../app.context';
import type { ClockClientInterface } from '../../clock/clock.domain';
import { useKeptScreenOn } from '../../screen-wake-lock/hooks/use-kept-screen-on.hook';
import { useRefusedRunSteps } from './use-refused-run-steps.hook';

const TICK_MILLISECONDS = 250;

export function useRoutineRun(id: string) {
  const { routineApi, taskApi, dayAndTimeApi, runLogApi, deviceTimeZone, clock, ids } =
    useAppClients();
  const [machine] = useState(() =>
    createRoutineRunMachine({ routineApi, taskApi, dayAndTimeApi, runLogApi }, clock)
  );
  const [runId] = useState(() => ids.createId());
  const [snapshot, send] = useMachine(machine, {
    input: { runId, routineId: id, deviceTimeZone: deviceTimeZone.readTimeZone() },
  });
  const state = toRoutineRunState(snapshot);
  const stepIds = useMemo(() => state.steps.map(step => step.stepId), [state.steps]);
  useRefusedRunSteps(stepIds, send);
  const isRunning = state.phase === 'running';
  const now = useTicker(clock, isRunning);
  const screenOn = useKeptScreenOn(isRunning);

  return {
    state,
    now,
    screenOn,
    confirmDone(): void {
      send({ type: 'doneConfirmed' });
    },
    pause(): void {
      const request = { id };
      const { signal } = new AbortController();
      const recording =
        state.phase === 'paused'
          ? routineApi.resumeRun(request, signal)
          : routineApi.pauseRun(request, signal);
      void recording.catch(() => undefined);
      send({ type: 'pauseToggled' });
    },
    stop(): void {
      send({ type: 'stopConfirmed' });
    },
    retry(): void {
      send({ type: 'retried' });
    },
  };
}

function useTicker(clock: ClockClientInterface, isTicking: boolean): number {
  const [now, setNow] = useState(() => readTime(clock));

  useEffect(() => {
    if (!isTicking) {
      return;
    }

    showTime(clock, setNow);
    const timer = setInterval(() => showTime(clock, setNow), TICK_MILLISECONDS);
    return () => clearInterval(timer);
  }, [clock, isTicking]);

  return now;
}

function readTime(clock: ClockClientInterface): number {
  const moment = clock.now();
  return moment.getTime();
}

function showTime(clock: ClockClientInterface, setNow: (time: number) => void): void {
  const time = readTime(clock);
  setNow(time);
}
