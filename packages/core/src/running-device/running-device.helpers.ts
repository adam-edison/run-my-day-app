import type { SavedRun } from '../routine-run/saved-run.domain';
import type {
  DeviceRuns,
  FollowingDevice,
  RunningDevice,
  RunningDeviceJoin,
  RunningDeviceRead,
  RunProgress,
} from './running-device.domain';
import { toLastCountedAt, toRunPausedFrom } from './run-paused-from.helpers';

export function joinRunningDevices({
  stored,
  sent,
  endedRunIds,
}: RunningDeviceJoin): RunningDevice {
  if (stored === null) {
    return sent;
  }

  const [winner, other] = isLater(stored, sent) ? [stored, sent] : [sent, stored];
  const otherRuns = other.runs
    .filter(run => !endedRunIds.includes(run.runId))
    .map(run => toRunPausedFrom(run, winner.takenAt));
  return { ...winner, runs: withFurtherRuns(winner.runs, otherRuns) };
}

export function toDeviceRuns({ device, server }: RunningDeviceRead): DeviceRuns {
  const { runs, elsewhere } = device;

  if (server === null || isOlderAnswer(server, device)) {
    return { runs, elsewhere };
  }

  if (server.deviceId === device.deviceId) {
    return { runs: withFurtherRuns(runs, server.runs), elsewhere: null };
  }

  return server.takenAt > device.takenAt
    ? { runs: [], elsewhere: server }
    : { runs, elsewhere: null };
}

export function toMovedRun(run: SavedRun, now: number): SavedRun {
  return { ...run, savedAt: toLastCountedAt(run, now) };
}

export function isFurtherAlong(run: RunProgress, other: RunProgress): boolean {
  const stepDifference = run.stepRuns.length - other.stepRuns.length;
  return stepDifference === 0 ? toPausedElapsed(run) > toPausedElapsed(other) : stepDifference > 0;
}

export function toTakenAt(now: number, lastTakenAt: number): number {
  return Math.max(now, lastTakenAt + 1);
}

function isOlderAnswer(server: RunningDevice, device: FollowingDevice): boolean {
  const isOlderOwnSave = server.deviceId === device.deviceId && server.savedAt < device.savedAt;
  return isOlderOwnSave || (device.elsewhere !== null && isLater(device.elsewhere, server));
}

function isLater(one: RunningDevice, other: RunningDevice): boolean {
  if (one.takenAt !== other.takenAt) {
    return one.takenAt > other.takenAt;
  }

  return one.deviceId === other.deviceId
    ? one.savedAt > other.savedAt
    : one.deviceId > other.deviceId;
}

function withFurtherRuns(runs: SavedRun[], others: SavedRun[]): SavedRun[] {
  const added = others.filter(other => runs.every(run => run.runId !== other.runId));
  const kept = runs.map(run => {
    const further = others.find(
      other => other.runId === run.runId && run.pausedAt !== null && isFurtherAlong(other, run)
    );
    return further ?? run;
  });
  return [...added, ...kept];
}

function toPausedElapsed({ currentStartedAt, pausedAt, pausedMilliseconds }: RunProgress): number {
  return pausedAt === null ? 0 : pausedAt - currentStartedAt - pausedMilliseconds;
}
