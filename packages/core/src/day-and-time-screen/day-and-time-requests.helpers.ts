import { fromCallback } from 'xstate';

import type { DayAndTimeVersion, SaveDayAndTimeRequest } from '../day-and-time/day-and-time.domain';
import type {
  DayAndTimeApiInterface,
  DayAndTimeRequestEvent,
  SaveDayAndTimeResult,
} from './day-and-time-screen.domain';

export function createHistoryLoadRequest(dayAndTimeApi: DayAndTimeApiInterface) {
  return fromCallback<DayAndTimeRequestEvent>(({ sendBack }) => {
    const controller = new AbortController();
    const answer = attemptHistoryLoad(dayAndTimeApi, controller.signal);
    void answer.then(sendBack);

    return () => controller.abort();
  });
}

export function createSettingsSaveRequest(dayAndTimeApi: DayAndTimeApiInterface) {
  return fromCallback<DayAndTimeRequestEvent, SaveDayAndTimeRequest>(({ input, sendBack }) => {
    const controller = new AbortController();
    const answer = attemptSettingsSave(dayAndTimeApi, input, controller.signal);
    void answer.then(sendBack);

    return () => controller.abort();
  });
}

async function attemptHistoryLoad(
  dayAndTimeApi: DayAndTimeApiInterface,
  signal: AbortSignal
): Promise<DayAndTimeRequestEvent> {
  try {
    const history = await dayAndTimeApi.listDayAndTimeHistory(signal);
    return toLoadedEvent(history);
  } catch {
    return { type: 'loadFailed' };
  }
}

function toLoadedEvent(history: DayAndTimeVersion[]): DayAndTimeRequestEvent {
  return { type: 'loaded', history };
}

async function attemptSettingsSave(
  dayAndTimeApi: DayAndTimeApiInterface,
  request: SaveDayAndTimeRequest,
  signal: AbortSignal
): Promise<DayAndTimeRequestEvent> {
  try {
    const result = await dayAndTimeApi.saveDayAndTime(request, signal);
    return toSaveEvent(result);
  } catch {
    return { type: 'saveUnconfirmed' };
  }
}

function toSaveEvent(result: SaveDayAndTimeResult): DayAndTimeRequestEvent {
  if (result.type === 'saved') {
    return { type: 'saved', version: result.version };
  }

  return { type: 'saveRefused', rejection: result.rejection };
}
