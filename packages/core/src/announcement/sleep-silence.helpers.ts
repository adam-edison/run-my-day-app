import type { EventTime } from '../block-run/block-schedule.domain';
import { isDuringSleep } from '../block-run/sleep.helpers';
import type { ListedRunState } from '../routine-run/run-list.domain';
import type { FollowedRuns } from './announcement.domain';

export function withoutEndsInSleep(
  run: ListedRunState,
  sleeps: EventTime[]
): FollowedRuns['runs'][number] {
  const { runId, isContinued, backgroundEndTimes, state } = run;
  const silentTimes = backgroundEndTimes.filter(endedAt => isDuringSleep(endedAt, sleeps));
  const isSilentEnd = state.phase === 'complete' && silentTimes.includes(state.currentStartedAt);
  const completedInnerRuns = state.completedInnerRuns.filter(
    ({ completedAt }) => !silentTimes.includes(completedAt)
  );
  const announcesEnd = isSilentEnd ? false : state.announcesEnd;
  const sleepStarts = sleeps.map(({ startsAt }) => startsAt);
  const pausedEndTimes = listPausedEndTimes(run).filter(endsAt => isDuringSleep(endsAt, sleeps));
  const silentEndTimes = [...sleepStarts, ...pausedEndTimes];
  const silenced = { ...state, announcesEnd, completedInnerRuns, silentEndTimes };
  return { runId, isContinued, state: silenced };
}

function listPausedEndTimes({ isEndedInPause, state }: ListedRunState): number[] {
  if (isEndedInPause) {
    return [state.currentStartedAt];
  }

  return state.phase === 'paused' && state.blockEndsAt !== null ? [state.blockEndsAt] : [];
}
