import { toDayAndTimeHistory, toUserDate } from '@run-my-day/core/day-and-time';
import {
  createTaskViewPlanMachine,
  type PlanClock,
  toTaskViewPlanState,
} from '@run-my-day/core/task-view-plan';
import { useMachine } from '@xstate/react';
import { useCallback, useEffect, useState } from 'react';

import { useAppClients } from '../../app.context';
import type { AppClients } from '../../app.domain';
import { useMinuteRender } from '../../clock/hooks/use-minute-render.hook';
import type { DeviceDataEvent } from '../../device-data/device-data-event.domain';
import { useRefreshOnReturn } from '../../navigation/hooks/use-refresh-on-return.hook';
import type { PlanActions } from '../task-view-plan.domain';

const minuteMilliseconds = 60_000;

const changeEvents: DeviceDataEvent[] = ['copyReplaced', 'changeQueued'];

export function useTaskViewPlan(viewId: string) {
  const clients = useAppClients();
  const { taskViewApi, taskListApi, clock } = clients;
  useMinuteRender(clock);
  const [machine] = useState(() =>
    createTaskViewPlanMachine({
      viewId,
      taskViewApi,
      openTaskApi: taskListApi,
      readClock: () => readMoment(clients),
    })
  );
  const [snapshot, send] = useMachine(machine);
  const refresh = useCallback(() => send({ type: 'refreshed' }), [send]);
  useRefreshOnReturn(refresh, changeEvents);

  const state = toTaskViewPlanState(snapshot);
  const read = state.phase === 'ready' ? state.read : null;
  const moment = readMoment(clients);
  const history = toDayAndTimeHistory(read?.dayAndTimeHistory ?? [], moment.deviceTimeZone);
  const today = toUserDate(history, moment.now);
  const isDayOver = read !== null && read.today !== today;
  useEffect(() => {
    if (isDayOver) {
      refresh();
    }
  }, [isDayOver, today, refresh]);

  const actions: PlanActions = {
    onChooseSpan: span => send({ type: 'spanChosen', span }),
    onMove: by => send({ type: 'moved', by }),
    onChooseCell: id => send({ type: 'cellChosen', id }),
  };

  if (state.phase !== 'ready') {
    return { phase: state.phase, refresh };
  }

  return { phase: state.phase, read: state.read, place: state.place, moment, actions, refresh };
}

function readMoment({
  deviceTimeZone,
  clock,
}: Pick<AppClients, 'deviceTimeZone' | 'clock'>): PlanClock {
  const minute = Math.floor(clock.now().getTime() / minuteMilliseconds) * minuteMilliseconds;
  return { deviceTimeZone: deviceTimeZone.readTimeZone(), now: new Date(minute).toISOString() };
}
