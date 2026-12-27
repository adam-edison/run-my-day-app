import { Temporal } from 'temporal-polyfill';

import { toDayAndTimeHistory, toUserDate } from '../day-and-time/user-date.helpers';
import { toMonthDayText } from '../task/due-text.helpers';
import type { LastRunMoment, RoutineRunStart, SavedRoutine } from './routine.domain';

const recentDayWords: Record<number, string> = { 0: 'today', 1: 'yesterday' };

export function toLastRunText(lastRunAt: string | null, moment: LastRunMoment): string {
  if (lastRunAt === null) {
    return 'Not run yet';
  }

  const history = toDayAndTimeHistory(moment.dayAndTimeHistory, moment.deviceTimeZone);
  const today = toUserDate(history, moment.now);
  const runDate = toUserDate(history, lastRunAt);
  const daysAgo = Temporal.PlainDate.from(runDate).until(today).days;
  return recentDayWords[daysAgo] ?? toMonthDayText(runDate, today);
}

export function withRunStart(routine: SavedRoutine, { startedAt }: RoutineRunStart): SavedRoutine {
  const isLatest =
    routine.lastRunAt === null || Date.parse(startedAt) > Date.parse(routine.lastRunAt);
  return isLatest ? { ...routine, lastRunAt: startedAt } : routine;
}
