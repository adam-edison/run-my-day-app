import type { RoutineRunPhase, RunRoutine, RunStep } from '../routine-run/routine-run.domain';
import { toPauseEndsAt } from '../routine-run/run-pause.helpers';
import { isAnnouncementOn } from '../task/announcement-setting.helpers';
import type {
  AnnouncedRun,
  Announcement,
  DueAnnouncement,
  StepMoment,
} from './announcement.domain';
import {
  toResumingText,
  toRoutineCompleteText,
  toRoutineStartText,
  toStepStartText,
} from './announcement-texts.helpers';

const MILLISECONDS_PER_SECOND = 1000;

const announcedPhases = new Set<RoutineRunPhase>(['running', 'paused', 'complete']);

export function isRunAnnounced({ phase }: Pick<AnnouncedRun, 'phase'>): boolean {
  return announcedPhases.has(phase);
}

export function toRunAnnouncements(run: AnnouncedRun): DueAnnouncement[] {
  const moments = isRunAnnounced(run) ? toStepMoments(run) : [];
  return moments.flatMap(({ index, dueAt }) => {
    const announcements = toAnnouncementsAt(run, index);
    return announcements.map(announcement => ({ ...announcement, dueAt }));
  });
}

export function toAnnouncementsLeft(run: AnnouncedRun): Announcement[] {
  if (!isRunAnnounced(run)) {
    return [];
  }

  const { steps, currentIndex } = run;
  const momentCount = steps.length + 1 - currentIndex;
  const indexes = Array.from({ length: momentCount }, (_, offset) => currentIndex + offset);
  return indexes.flatMap(index => toAnnouncementsAt(run, index));
}

function toStepMoments(run: AnnouncedRun): StepMoment[] {
  const { steps, currentIndex, currentStartedAt } = run;
  const moments = [{ index: currentIndex, dueAt: currentStartedAt }];
  const stepsLeft = steps.slice(currentIndex);
  const waitingOffset = stepsLeft.findIndex(step => step.waitForDone);
  const endingSteps = waitingOffset === -1 ? stepsLeft : stepsLeft.slice(0, waitingOffset);
  let dueAt = toEndAfterPause(run);

  if (!Number.isFinite(dueAt)) {
    return moments;
  }

  for (const offset of endingSteps.keys()) {
    moments.push({ index: currentIndex + offset + 1, dueAt });
    const nextStep = stepsLeft[offset + 1];
    dueAt += (nextStep?.estimateSeconds ?? 0) * MILLISECONDS_PER_SECOND;
  }

  return moments;
}

function toEndAfterPause(run: AnnouncedRun): number {
  const { currentEndsAt, pausedAt } = run;
  return pausedAt === null ? currentEndsAt : currentEndsAt + toPauseEndsAt(run) - pausedAt;
}

function toAnnouncementsAt(run: AnnouncedRun, index: number): Announcement[] {
  const step = run.steps[index];
  const before = toRoutinePath(run, run.steps[index - 1]);
  const after = toRoutinePath(run, step);
  const changedDepth = before.findIndex(({ key }, depth) => after[depth]?.key !== key);
  const sharedCount = changedDepth === -1 ? before.length : changedDepth;
  const ended = before.slice(sharedCount).reverse();
  const started = after.slice(sharedCount);
  const announcedEnds = ended.filter(({ announcesEnd }) => isAnnouncementOn(announcesEnd));
  const announcedStarts = started.filter(({ announcesStart }) => isAnnouncementOn(announcesStart));
  return [
    ...announcedEnds.map(({ key, name }) => ({
      key: `${index}:end:${key}`,
      text: toRoutineCompleteText(name),
    })),
    ...announcedStarts.map(({ key, name }) => ({
      key: `${index}:start:${key}`,
      text: toRoutineStartText(name),
    })),
    ...toStepAnnouncements(step, index),
  ];
}

function toRoutinePath(run: AnnouncedRun, step: RunStep | undefined): RunRoutine[] {
  const { routineName: name, announcesStart, announcesEnd } = run;
  return step === undefined
    ? []
    : [{ key: 'run', name, announcesStart, announcesEnd }, ...step.routines];
}

function toStepAnnouncements(step: RunStep | undefined, index: number): Announcement[] {
  if (step === undefined) {
    return [];
  }

  const { taskTitle, stepTitle, estimateSeconds, announcesStart, announcesResuming } = step;
  const resuming = { key: `${index}:resuming`, text: toResumingText(taskTitle) };
  const start = { key: `${index}:step`, text: toStepStartText(stepTitle, estimateSeconds) };
  return [
    ...(announcesResuming === true ? [resuming] : []),
    ...(isAnnouncementOn(announcesStart) ? [start] : []),
  ];
}
