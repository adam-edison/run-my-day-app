import { emptyEventMemory } from '../routine-run/event-memory.helpers';
import type { SavedRun } from '../routine-run/saved-run.domain';
import { isRunWaiting } from '../routine-run/saved-run.helpers';
import { toJoinedStepEnds } from './early-step-ends.helpers';
import { isEventTaken, toJoinedMemory } from './joined-events.helpers';
import { toJoinedTasks } from './joined-tasks.helpers';
import type {
  DeviceMoment,
  FollowingDevice,
  JoinedDeviceRuns,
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
    .filter(run => !endedRunIds.includes(run.runId) && !isEventTaken(run, winner))
    .map(run => toRunPausedFrom(run, winner.takenAt));
  const runs = withFurtherRuns(winner.runs, otherRuns);
  const background = toJoinedTasks({ winner, other, runs });
  const eventMemory = toJoinedMemory(winner.eventMemory, other.eventMemory);
  const earlyStepEnds = toJoinedStepEnds(winner, other);
  return { ...winner, runs, background, earlyStepEnds, eventMemory };
}

export function toDeviceRuns({ device, server }: RunningDeviceRead): JoinedDeviceRuns {
  const { runs, background, earlyStepEnds, eventMemory, elsewhere } = device;

  if (server === null || isOlderAnswer(server, device)) {
    return { runs, background, earlyStepEnds, eventMemory, elsewhere };
  }

  if (server.deviceId === device.deviceId) {
    const serverRuns = server.runs.filter(run => !isEventTaken(run, device));
    const joined = withFurtherRuns(runs, serverRuns);
    const tasks = toJoinedTasks({ winner: device, other: server, runs: joined });
    const memory = toJoinedMemory(eventMemory, server.eventMemory);
    return {
      runs: joined,
      background: tasks,
      earlyStepEnds: toJoinedStepEnds(device, server),
      eventMemory: memory,
      elsewhere: null,
    };
  }

  return isLater(server, device)
    ? {
        runs: [],
        background: [],
        earlyStepEnds: [],
        eventMemory: emptyEventMemory,
        elsewhere: server,
      }
    : { runs, background, earlyStepEnds, eventMemory, elsewhere: null };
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

function isLater(one: DeviceMoment, other: DeviceMoment): boolean {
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
    const isHeld = run.pausedAt !== null || isRunWaiting(run);
    const further = others.find(
      other => other.runId === run.runId && isHeld && isFurtherAlong(other, run)
    );
    return further ?? run;
  });
  return [...added, ...kept];
}

function toPausedElapsed({ currentStartedAt, pausedAt, pausedMilliseconds }: RunProgress): number {
  return pausedAt === null ? 0 : pausedAt - currentStartedAt - pausedMilliseconds;
}
