import { defaultStepRunsInBackground } from './step-limits.domain';
import { toTaskLabels } from '../label/label-references.helpers';
import { toMusicSetting } from '../run-music/music-setting.helpers';
import { isAnnouncementOn } from './announcement-setting.helpers';
import { toSortedJson } from './sorted-json.helpers';
import { toStartSounds } from './start-sound.helpers';
import { toPlacedGroups } from './step-tree.helpers';
import type { TaskEdit } from './task-edit.domain';
import type { Task, TaskStatus } from './task.domain';

export function isTerminalStatus(status: TaskStatus): boolean {
  return status === 'done' || status === 'canceled';
}

export function isLockedStatus(status: TaskStatus): boolean {
  return isTerminalStatus(status) || status === 'archived';
}

export function isLockedTaskEdited(saved: Task, edit: TaskEdit): boolean {
  return isLockedStatus(saved.status) && toEditedFields(saved) !== toEditedFields(edit);
}

function toEditedFields(edit: TaskEdit): string {
  const { title, priority, notes, groups, steps, due, repeat } = edit;
  const labels = toTaskLabels(edit);
  const stepFields = steps.map(step => {
    const startSounds = toStartSounds({ id: step.id ?? '', startSounds: step.startSounds });
    return {
      id: step.id,
      title: step.title,
      estimateSeconds: step.estimateSeconds,
      loopCount: step.loopCount,
      waitForDone: step.waitForDone,
      announcesStart: isAnnouncementOn(step.announcesStart),
      startSounds: toSortedJson(startSounds),
      music: toMusicSetting(step.music),
      runsInBackground: step.runsInBackground ?? defaultStepRunsInBackground,
      groupId: step.groupId ?? null,
    };
  });
  const groupFields = toPlacedGroups(groups, steps).map(group => ({
    id: group.id,
    name: group.name,
    loopCount: group.loopCount,
    position: group.position,
    parentGroupId: group.parentGroupId ?? null,
  }));
  return toSortedJson({
    title,
    priority,
    labels,
    notes,
    announcesResuming: isAnnouncementOn(edit.announcesResuming),
    extraCompletions: edit.extraCompletions ?? false,
    groups: groupFields,
    steps: stepFields,
    due,
    repeat,
  });
}
