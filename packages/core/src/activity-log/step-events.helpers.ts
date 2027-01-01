import type { StartSoundName } from '../own-sound/start-sound-name.domain';
import { toStartSoundNames } from '../own-sound/start-sound-name.helpers';
import type { StepMusicValue } from '../run-music/music-setting.domain';
import { defaultMusic, toStepMusicValue } from '../run-music/music-setting.helpers';
import { isAnnouncementOn } from '../task/announcement-setting.helpers';
import { toStartSounds } from '../task/start-sound.helpers';
import { defaultStepRunsInBackground } from '../task/step-limits.domain';
import type { Task } from '../task/task.domain';
import type { ActivityEvent, EditEventAction } from './activity-log.domain';
import { toMergedEditAction } from './edit-merging.helpers';
import { toFieldChange } from './field-change.helpers';
import type {
  PresentStepState,
  StepChange,
  StepChangeEvent,
  StepEditedChanges,
  StepEventFields,
  StepSave,
  StepSettingNames,
  StepState,
} from './step-events.domain';

const onlyAnnouncement: StartSoundName[] = [{ type: 'announcement' }];

export function toStepChanges({ before, after, ...names }: StepSave): StepChange[] {
  const stepIds = [...after.steps, ...before.steps].map(step => step.id);
  const uniqueIds = [...new Set(stepIds)];
  const changes = uniqueIds.map(stepId => ({
    stepId,
    before: toStepState(before, stepId, names),
    after: toStepState(after, stepId, names),
  }));
  return changes.filter(change => !isSameState(change.before, change.after));
}

export function toStepEditAction(
  openEvents: ActivityEvent[],
  change: StepChange,
  occurredAt: string
): EditEventAction {
  const [open] = openEvents;
  const visitStart = open === undefined ? change.before : toVisitStart(open, change.before);
  const fields = { itemId: change.stepId, occurredAt };
  const [event] = toStepChangeEvents(visitStart, change.after, fields);
  return toMergedEditAction(open, event);
}

function toStepChangeEvents(
  oldState: StepState,
  newState: StepState,
  { itemId, occurredAt }: StepEventFields
): StepChangeEvent[] {
  const fields = { occurredAt, itemType: 'step' as const, itemId };

  if (oldState.type === 'missing') {
    return newState.type === 'missing' ? [] : [{ ...fields, ...toAddedChanges(newState) }];
  }

  if (newState.type === 'missing') {
    return [{ ...fields, ...toDeletedChanges(oldState) }];
  }

  const changes = toFieldChanges(oldState, newState);
  return Object.keys(changes).length === 0 ? [] : [{ ...fields, eventType: 'edited', changes }];
}

function toVisitStart(open: ActivityEvent, beforeSave: StepState): StepState {
  if (open.itemType !== 'step' || open.eventType === 'added') {
    return { type: 'missing' };
  }

  if (open.eventType === 'deleted') {
    const { title, estimateSeconds, loopCount, waitForDone } = open.changes;
    const { runsInBackground, announcesStart, startSounds, music } = open.changes;
    return {
      type: 'present',
      title: title.old,
      estimateSeconds: estimateSeconds.old,
      loopCount: loopCount.old,
      waitForDone: waitForDone.old,
      runsInBackground: runsInBackground?.old,
      announcesStart: isAnnouncementOn(announcesStart?.old),
      startSounds: startSounds?.old,
      music: music?.old,
    };
  }

  if (open.eventType !== 'edited' || beforeSave.type === 'missing') {
    return beforeSave;
  }

  return toEditStart(open.changes, beforeSave);
}

function toEditStart(changes: StepEditedChanges, beforeSave: PresentStepState): StepState {
  return {
    type: 'present',
    title: toOldValue(changes.title, beforeSave.title),
    estimateSeconds: toOldValue(changes.estimateSeconds, beforeSave.estimateSeconds),
    loopCount: toOldValue(changes.loopCount, beforeSave.loopCount),
    waitForDone: toOldValue(changes.waitForDone, beforeSave.waitForDone),
    runsInBackground: toOldValue(changes.runsInBackground, beforeSave.runsInBackground),
    announcesStart: toOldValue(changes.announcesStart, beforeSave.announcesStart),
    startSounds: toOldValue(changes.startSounds, beforeSave.startSounds),
    music: toOldValue(changes.music, beforeSave.music),
  };
}

function toOldValue<Value>(change: { old: Value } | undefined, savedValue: Value): Value {
  return change === undefined ? savedValue : change.old;
}

function toAddedChanges(step: PresentStepState) {
  const { title, estimateSeconds, loopCount, waitForDone } = step;
  const { runsInBackground, announcesStart, startSounds, music } = step;
  return {
    eventType: 'added' as const,
    changes: {
      title: { old: null, new: title },
      estimateSeconds: { old: null, new: estimateSeconds },
      loopCount: { old: null, new: loopCount },
      waitForDone: { old: null, new: waitForDone },
      ...(runsInBackground === true ? { runsInBackground: { old: null, new: true } } : {}),
      announcesStart: { old: null, new: announcesStart },
      ...(startSounds === undefined ? {} : { startSounds: { old: null, new: startSounds } }),
      ...(music === undefined ? {} : { music: { old: null, new: music } }),
    },
  };
}

function toDeletedChanges(step: PresentStepState) {
  const { title, estimateSeconds, loopCount, waitForDone } = step;
  const { runsInBackground, announcesStart, startSounds, music } = step;
  return {
    eventType: 'deleted' as const,
    changes: {
      title: { old: title, new: null },
      estimateSeconds: { old: estimateSeconds, new: null },
      loopCount: { old: loopCount, new: null },
      waitForDone: { old: waitForDone, new: null },
      ...(runsInBackground === true ? { runsInBackground: { old: true, new: null } } : {}),
      announcesStart: { old: announcesStart, new: null },
      ...(startSounds === undefined ? {} : { startSounds: { old: startSounds, new: null } }),
      ...(music === undefined ? {} : { music: { old: music, new: null } }),
    },
  };
}

function toFieldChanges(before: PresentStepState, after: PresentStepState) {
  const { runsInBackground: ranBefore = defaultStepRunsInBackground } = before;
  const { runsInBackground: runsAfter = defaultStepRunsInBackground } = after;
  const { startSounds: soundsBefore = onlyAnnouncement } = before;
  const { startSounds: soundsAfter = onlyAnnouncement } = after;
  const musicBefore: StepMusicValue = before.music ?? defaultMusic;
  const musicAfter: StepMusicValue = after.music ?? defaultMusic;
  return {
    ...toFieldChange('title', before.title, after.title),
    ...toFieldChange('estimateSeconds', before.estimateSeconds, after.estimateSeconds),
    ...toFieldChange('loopCount', before.loopCount, after.loopCount),
    ...toFieldChange('waitForDone', before.waitForDone, after.waitForDone),
    ...toFieldChange('runsInBackground', ranBefore, runsAfter),
    ...toFieldChange('announcesStart', before.announcesStart, after.announcesStart),
    ...toFieldChange('startSounds', soundsBefore, soundsAfter),
    ...toFieldChange('music', musicBefore, musicAfter),
  };
}

function toStepState(
  task: Task,
  stepId: string,
  { ownSounds, playlists = [] }: StepSettingNames
): StepState {
  const step = task.steps.find(candidate => candidate.id === stepId);

  if (step === undefined) {
    return { type: 'missing' };
  }

  const { title, estimateSeconds, loopCount, waitForDone } = step;
  const announcesStart = isAnnouncementOn(step.announcesStart);
  const sounds = toStartSounds(step);
  const names = toStartSoundNames(sounds, ownSounds);
  const isOnlyAnnouncement = JSON.stringify(names) === JSON.stringify(onlyAnnouncement);
  const startSounds = isOnlyAnnouncement ? undefined : names;
  const settings = { title, estimateSeconds, loopCount, waitForDone, announcesStart };
  const music = toStepMusicValue(step.music, playlists);
  return {
    type: 'present',
    ...settings,
    startSounds,
    ...(step.runsInBackground === true ? { runsInBackground: true } : {}),
    ...(music.type === 'alreadyPlaying' ? {} : { music }),
  };
}

function isSameState(first: StepState, second: StepState): boolean {
  return JSON.stringify(first) === JSON.stringify(second);
}
