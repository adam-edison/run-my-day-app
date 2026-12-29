import type { Routine } from '../routine/routine.domain';
import { isTaskRunnable } from '../routine-run/run-plan.helpers';
import { isAnnouncementOn } from '../task/announcement-setting.helpers';
import type { Task } from '../task/task.domain';
import type { SpeechSources } from './announcement.domain';
import {
  toResumingText,
  toRoutineCompleteText,
  toRoutineStartText,
  toStepStartText,
} from './announcement-texts.helpers';
import { toAnnouncementsLeft } from './run-announcements.helpers';

export function toSpeechTexts({ run, routines, tasks }: SpeechSources): string[] {
  const texts = [
    ...toAnnouncementsLeft(run).map(({ text }) => text),
    ...routines.flatMap(toRoutineTexts),
    ...tasks.flatMap(toTaskTexts),
  ];
  return [...new Set(texts)];
}

function toRoutineTexts(routine: Routine): string[] {
  const { name, isArchived, announcesStart, announcesEnd, entries } = routine;

  if (isArchived) {
    return [];
  }

  return [
    ...(isAnnouncementOn(announcesStart) ? [toRoutineStartText(name)] : []),
    ...entries.flatMap(entry =>
      'task' in entry ? toTaskTexts(entry.task) : toRoutineTexts(entry.routine)
    ),
    ...(isAnnouncementOn(announcesEnd) ? [toRoutineCompleteText(name)] : []),
  ];
}

function toTaskTexts(task: Task): string[] {
  if (!isTaskRunnable(task)) {
    return [];
  }

  const announcedSteps = task.steps.filter(step => isAnnouncementOn(step.announcesStart));
  return [
    ...(isAnnouncementOn(task.announcesResuming) ? [toResumingText(task.title)] : []),
    ...announcedSteps.map(step => toStepStartText(step.title, step.estimateSeconds)),
  ];
}
