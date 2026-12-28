import { toContextAfterPause, toPausedContents } from '../routine-run/run-pause.helpers';
import type { SavedRun } from '../routine-run/saved-run.domain';
import type {
  DeviceRuns,
  FollowingDevice,
  RunningDevice,
  RunningDeviceJoin,
  RunningDeviceRead,
} from './running-device.domain';

const LONGEST_LIVE_SAVE_MILLISECONDS = 35_000;

export function joinRunningDevices({
  stored,
  sent,
  endedRunIds,
}: RunningDeviceJoin): RunningDevice {
  if (stored === null) {
    return sent;
  }

  const [winner, other] = isLater(stored, sent) ? [stored, sent] : [sent, stored];
  const otherRuns = withoutRuns(other.runs, winner.runs);
  const waitingRuns = otherRuns
    .filter(run => !endedRunIds.includes(run.runId))
    .map(run => toRunPausedFrom(run, winner.takenAt));
  return { ...winner, runs: [...waitingRuns, ...winner.runs] };
}

export function toDeviceRuns({ device, server }: RunningDeviceRead): DeviceRuns {
  const { runs, elsewhere } = device;

  if (server === null || isOlderAnswer(server, device)) {
    return { runs, elsewhere };
  }

  if (server.deviceId === device.deviceId) {
    const joinedRuns = withoutRuns(server.runs, runs);
    return { runs: [...joinedRuns, ...runs], elsewhere: null };
  }

  return server.takenAt > device.takenAt
    ? { runs: [], elsewhere: server }
    : { runs, elsewhere: null };
}

export function toMovedRun(run: SavedRun, now: number): SavedRun {
  const isLive = now - run.savedAt <= LONGEST_LIVE_SAVE_MILLISECONDS;
  return isLive ? { ...run, savedAt: now } : run;
}

export function toTakenAt(now: number, lastTakenAt: number): number {
  return Math.max(now, lastTakenAt + 1);
}

function isOlderAnswer(server: RunningDevice, device: FollowingDevice): boolean {
  const isOlderOwnSave = server.deviceId === device.deviceId && server.savedAt < device.savedAt;
  return isOlderOwnSave || server.takenAt < (device.elsewhere?.takenAt ?? 0);
}

function isLater(one: RunningDevice, other: RunningDevice): boolean {
  if (one.takenAt !== other.takenAt) {
    return one.takenAt > other.takenAt;
  }

  return one.deviceId === other.deviceId
    ? one.savedAt > other.savedAt
    : one.deviceId > other.deviceId;
}

function withoutRuns(runs: SavedRun[], others: SavedRun[]): SavedRun[] {
  return runs.filter(run => others.every(other => other.runId !== run.runId));
}

function toRunPausedFrom(savedRun: SavedRun, from: number): SavedRun {
  const { pauseSeconds = null, pauseChanges = [] } = savedRun;
  const run = toContextAfterPause({ ...savedRun, pauseSeconds, pauseChanges }, from);

  if (run.pausedAt !== null && run.pauseSeconds === null) {
    return run;
  }

  const stepCountsFrom = run.currentStartedAt + run.pausedMilliseconds;
  const pausedAt = Math.max(from, stepCountsFrom);
  return { ...run, ...toPausedContents(run, pausedAt, null) };
}
