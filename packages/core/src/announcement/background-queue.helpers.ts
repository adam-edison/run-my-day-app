import { toBackgroundEndsAt } from '../routine-run/background-step.helpers';
import { isDuringSleep } from '../block-run/sleep.helpers';
import type { BackgroundTask } from '../routine-run/background-task.domain';
import { listFirstBackgroundSteps } from '../routine-run/background-task.helpers';
import { isGoingPhase } from '../routine-run/run-list-state.helpers';
import { toPauseEndsAt } from '../routine-run/run-pause.helpers';
import type { RunStep } from '../routine-run/run-step.domain';
import type { AnnouncementMusicSettings } from '../run-music/announcement-music.domain';
import type {
  AnnouncedRun,
  AnnouncementMoment,
  AnnouncementQueue,
  DueAnnouncement,
  FollowedRuns,
} from './announcement.domain';
import { followAnnouncements } from './announcement-queue.helpers';
import { toShownMusicSettings, toStepRoutine } from './routine-path.helpers';
import { toStepAnnouncements } from './run-announcements.helpers';

const MILLISECONDS_PER_SECOND = 1000;

export function followBackgroundTask(
  queue: AnnouncementQueue,
  { task, runs, sleeps }: { task: BackgroundTask } & Pick<FollowedRuns, 'runs' | 'sleeps'>,
  moment: AnnouncementMoment & { freeAt: number }
): AnnouncementQueue {
  const paused = listPausedRun(runs);
  const queuedKeys = queue.announcements.map(({ key }) => key);
  const host = runs.find(
    ({ runId, state }) => runId === task.hostRunId && isGoingPhase(state.phase)
  );
  const announced = listLaterStarts(task, step =>
    host === undefined ? toShownMusicSettings(runs) : toStepRoutine(host.state, step)
  ).filter(
    ({ key, dueAt }) =>
      (dueAt >= moment.now || queuedKeys.includes(key)) &&
      !isDuringPause(dueAt, paused) &&
      !isDuringSleep(dueAt, sleeps)
  );
  const place = {
    currentIndex: task.currentIndex,
    currentStartedAt: task.startedAt,
    pausedAt: paused[0]?.pausedAt ?? null,
    pauseSeconds: paused[0]?.pauseSeconds ?? null,
  };
  return followAnnouncements(queue, { announced, place }, moment);
}

export function listPausedRun(runs: FollowedRuns['runs']): AnnouncedRun[] {
  const states = runs.map(({ state }) => state);
  const isPlaying = states.some(({ phase }) => phase === 'running' || phase === 'waiting');
  const paused = states.filter(({ phase }) => phase === 'paused');
  return isPlaying ? [] : paused.slice(-1);
}

function listLaterStarts(
  task: BackgroundTask,
  toMusic: (step: RunStep) => AnnouncementMusicSettings
): DueAnnouncement[] {
  const steps = listFirstBackgroundSteps(task.steps);
  const starts: DueAnnouncement[] = [];
  let dueAt = task.startedAt;
  let endsAt = toBackgroundEndsAt(task);

  for (const [index, step] of steps.entries()) {
    if (index > task.currentIndex) {
      dueAt = endsAt;
      endsAt += step.estimateSeconds * MILLISECONDS_PER_SECOND;
    }

    if (index > 0 && index >= task.currentIndex) {
      const music = toMusic(step);
      const resumed = { ...step, isResumed: false };
      const announcements = toStepAnnouncements(resumed, { index, dueAt }, music);
      starts.push(...announcements);
    }
  }

  return starts;
}

function isDuringPause(dueAt: number, paused: AnnouncedRun[]): boolean {
  return paused.some(
    run => run.pausedAt !== null && dueAt > run.pausedAt && dueAt < toPauseEndsAt(run)
  );
}
