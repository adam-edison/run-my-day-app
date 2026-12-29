import { toContextAfterPause, toPausedContents } from '../routine-run/run-pause.helpers';
import type { PauseChange } from '../routine-run/run-record.domain';
import type { SavedRun } from '../routine-run/saved-run.domain';
import { isRunWaiting } from '../routine-run/saved-run.helpers';
import type { RunStop } from './running-device.domain';

const LONGEST_LIVE_SAVE_MILLISECONDS = 35_000;

export function toLastCountedAt({ savedAt }: Pick<SavedRun, 'savedAt'>, now: number): number {
  return now - savedAt <= LONGEST_LIVE_SAVE_MILLISECONDS ? now : savedAt;
}

export function toRunPausedFrom(run: SavedRun, laterStart: number): SavedRun {
  if (isRunWaiting(run)) {
    return run;
  }

  const { currentStartedAt } = run;
  const from = Math.max(laterStart, currentStartedAt);

  if (run.isStepStarted === false) {
    return { ...run, pausedAt: run.pausedAt ?? from, pauseSeconds: null };
  }

  const elapsed = toElapsedAt(run, from);
  const pauseChanges = (run.pauseChanges ?? []).filter(change => toMoment(change) <= from);
  const [pause] = listOpenPauses(pauseChanges, currentStartedAt);

  if (pause?.lengthSeconds === null) {
    const pausedAt = toMoment(pause);
    const pausedMilliseconds = pausedAt - currentStartedAt - elapsed;
    return { ...run, pausedAt, pauseSeconds: null, pausedMilliseconds, pauseChanges };
  }

  const pausedAt = pause === undefined ? null : toMoment(pause);
  const pauseSeconds = pause?.lengthSeconds ?? null;
  const paused = toContextAfterPause(
    { ...run, isStepStarted: true, pausedAt, pauseSeconds, pauseChanges },
    from
  );
  const pausedMilliseconds = from - currentStartedAt - elapsed;
  return { ...run, ...toPausedContents(paused, from, null), pausedMilliseconds };
}

function listOpenPauses(changes: PauseChange[], stepStartedAt: number) {
  const last = changes.slice(-1).filter(change => toMoment(change) >= stepStartedAt);
  return last.flatMap(change => (change.type === 'paused' ? [change] : []));
}

function toElapsedAt(run: SavedRun, from: number): number {
  const { currentStartedAt, pauseChanges = [], downtimes = [] } = run;
  const countedUntil = toLastCountedAt(run, from);
  const stops = [...toPauses(pauseChanges), ...downtimes];
  return stops.reduce((elapsed, { startedAt, endedAt }) => {
    const stoppedFrom = Math.max(startedAt, currentStartedAt);
    const stoppedUntil = Math.min(endedAt, countedUntil);
    return elapsed - Math.max(0, stoppedUntil - stoppedFrom);
  }, countedUntil - currentStartedAt);
}

function toPauses(changes: PauseChange[]): RunStop[] {
  return changes.flatMap((change, index) => {
    if (change.type === 'resumed') {
      return [];
    }

    const [next] = changes.slice(index + 1, index + 2);
    const endedAt = next === undefined ? Number.POSITIVE_INFINITY : toMoment(next);
    return [{ startedAt: toMoment(change), endedAt }];
  });
}

function toMoment({ occurredAt }: PauseChange): number {
  return Date.parse(occurredAt);
}
