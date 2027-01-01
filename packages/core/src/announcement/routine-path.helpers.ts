import { listRoutines } from '../routine-run/inner-run.helpers';
import { isGoingPhase } from '../routine-run/run-list-state.helpers';
import type { RunRoutine, RunStep } from '../routine-run/run-step.domain';
import { toRoutineSettings } from '../routine/routine-settings.helpers';
import type { AnnouncementMusicSettings } from '../run-music/announcement-music.domain';
import { toAnnouncementMusicSettings } from '../run-music/announcement-music.helpers';
import type { AnnouncedRun, FollowedRuns } from './announcement.domain';

export function toShownMusicSettings(runs: FollowedRuns['runs']): AnnouncementMusicSettings {
  const shown = runs.filter(({ state }) => isGoingPhase(state.phase)).at(-1);
  return shown === undefined ? {} : toCurrentMusicSettings(shown.state);
}

export function toCurrentMusicSettings(run: AnnouncedRun): AnnouncementMusicSettings {
  const step = run.steps[run.currentIndex] ?? run.steps.at(-1);
  const routine = step === undefined ? run : toStepRoutine(run, step);
  return toAnnouncementMusicSettings(routine);
}

export function toRoutineSpan(paths: RunRoutine[][]) {
  const firstIndexes = new Map<string, number>();
  const lastIndexes = new Map<string, number>();

  for (const [index, path] of paths.entries()) {
    for (const { key } of path) {
      firstIndexes.set(key, firstIndexes.get(key) ?? index);
      lastIndexes.set(key, index);
    }
  }

  return { firstIndexes, lastIndexes };
}

export function toRoutinePath(run: AnnouncedRun, step: RunStep): RunRoutine[] {
  const inner = listRoutines(run, step).map(routine => ({
    ...routine,
    key: routine.runId ?? routine.key,
  }));
  return [toRootRoutine(run), ...inner];
}

export function toStepRoutine(run: AnnouncedRun, step: RunStep): AnnouncementMusicSettings {
  return listRoutines(run, step).at(-1) ?? run;
}

export function toRootRoutine(run: AnnouncedRun): RunRoutine {
  return { key: 'run', name: run.name, ...toRoutineSettings(run) };
}
