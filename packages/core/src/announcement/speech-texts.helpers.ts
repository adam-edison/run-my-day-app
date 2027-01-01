import type { SavedRoutine } from '../routine/routine.domain';
import type { BackgroundTask } from '../routine-run/background-task.domain';
import { toReturnedSteps } from '../routine-run/background-task.helpers';
import { isAnnouncementOn } from '../task/announcement-setting.helpers';
import { isSpoken } from '../task/start-sound.helpers';
import { isLockedStatus } from '../task/task-lock.helpers';
import type { Task } from '../task/task.domain';
import type {
  AnnouncedRun,
  PlannedAnnouncement,
  RunnableItems,
  RunnableTextSources,
  SpeechTextSources,
} from './announcement.domain';
import {
  toResumingText,
  toRoutineCompleteText,
  toRoutineStartText,
  toStepStartText,
} from './announcement-texts.helpers';
import { listLateWarningTexts } from './block-announcements.helpers';
import { toPlannedAnnouncements, toStepAnnouncements } from './run-announcements.helpers';

export function toSpeechTexts({
  run,
  pausedRuns,
  dayTexts,
  runnableTexts,
}: SpeechTextSources): string[] {
  const texts = [
    ...toPlannedTexts(run),
    ...run.background.flatMap(toReturningTexts),
    ...pausedRuns.flatMap(toPlannedTexts),
    ...dayTexts,
    ...runnableTexts,
  ];
  return [...new Set(texts)];
}

export function toRunnableTexts({ routines, textsByTask }: RunnableItems): string[] {
  const routinePairs = routines.map(routine => [routine.id, routine] as const);
  const routinesById = new Map(routinePairs);
  const texts = [
    ...routines.flatMap(routine => toRoutineTexts(routine, { routinesById, textsByTask })),
    ...[...textsByTask.values()].flat(),
  ];
  return [...new Set(texts)];
}

export function toTaskTexts(task: Task): string[] {
  if (isLockedStatus(task.status)) {
    return [];
  }

  const announcedSteps = task.steps.filter(
    step => isAnnouncementOn(step.announcesStart) && isSpoken(step)
  );
  return [
    ...announcedSteps.map(step => toStepStartText(step.title)),
    ...(isAnnouncementOn(task.announcesResuming) ? [toResumingText(task.title)] : []),
  ];
}

function toPlannedTexts(run: AnnouncedRun): string[] {
  const planned = toPlannedAnnouncements(run);
  return [...toSpokenTexts(planned), ...listLateWarningTexts(run)];
}

function toReturningTexts(task: BackgroundTask): string[] {
  const returning = toReturnedSteps({ ...task, currentIndex: task.currentIndex + 1 });
  const announcements = returning.flatMap((step, index) =>
    toStepAnnouncements(step, { index, dueAt: 0 })
  );
  return toSpokenTexts(announcements);
}

function toSpokenTexts(announcements: PlannedAnnouncement[]): string[] {
  return announcements.filter(isSpoken).map(({ text }) => text);
}

function toRoutineTexts(
  { name, isArchived, announcesStart, announcesEnd, entries }: SavedRoutine,
  { routinesById, textsByTask }: RunnableTextSources
): string[] {
  if (isArchived) {
    return [];
  }

  const entryTexts = entries.flatMap(entry => {
    if ('taskId' in entry) {
      return textsByTask.get(entry.taskId) ?? [];
    }

    if ('taskViewId' in entry) {
      return [];
    }

    const inner = routinesById.get(entry.routineId);
    return inner === undefined ? [] : toRoutineTexts(inner, { routinesById, textsByTask });
  });
  return [
    ...(isAnnouncementOn(announcesStart) ? [toRoutineStartText(name)] : []),
    ...entryTexts,
    ...(isAnnouncementOn(announcesEnd) ? [toRoutineCompleteText(name)] : []),
  ];
}
