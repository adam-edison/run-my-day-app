import type { Identified, ItemEdit } from '../change/item-changes.domain';
import {
  applyItemChanges,
  hasItemChanges,
  isOrderChanged,
  toIds,
  toItemChanges,
  toItemOrder,
  toItemsById,
  toOrderedItems,
} from '../change/item-changes.helpers';
import { toMusicSetting } from '../run-music/music-setting.helpers';
import { isAnnouncementOn } from './announcement-setting.helpers';
import { toStartSoundChanges, toStartSounds, withStartSoundChanges } from './start-sound.helpers';
import type {
  ChangedStep,
  IdentifiedStepRequest,
  StepChanges,
  StepItemChanges,
  StepList,
} from './step-changes.domain';
import type { StepTreeEntry, StepTreeItem } from './step-group.domain';
import { defaultStepRunsInBackground } from './step-limits.domain';
import { freshProgress } from './step-loops.helpers';
import type { StepGroupRequest } from './step-request.domain';
import { toFlatSteps, hasSameOuterGroup, toNestedItems, toStepTree } from './step-tree.helpers';
import type { Task } from './task.domain';

export function toStepList({ groups, steps }: Pick<Task, 'groups' | 'steps'>): StepList {
  const stepRequests = steps.map(({ id, title, estimateSeconds, loopCount, groupId, ...step }) => ({
    id,
    title,
    estimateSeconds,
    loopCount,
    waitForDone: step.waitForDone,
    runsInBackground: step.runsInBackground,
    announcesStart: step.announcesStart,
    startSounds: step.startSounds,
    music: step.music,
    groupId,
  }));
  return { groups, steps: stepRequests };
}

export function toStepChanges(before: StepList, after: StepList): StepChanges {
  const groups = toGroupChanges(before.groups, after.groups);
  const steps = toStepItemChanges(before, after);
  const beforeIds = toOutline(before).map(item => item.id);
  const afterIds = toOutline(after).map(item => item.id);
  const order = toItemOrder(beforeIds, afterIds);
  return isOrderChanged(order, beforeIds) ? { groups, steps, order } : { groups, steps };
}

export function hasStepChanges({ groups, steps, order }: StepChanges): boolean {
  return hasItemChanges(groups) || hasItemChanges(steps) || order !== undefined;
}

export function applyStepChanges(before: StepList, changes: StepChanges): StepList {
  const groups = applyItemChanges(before.groups, changes.groups);
  const steps = applyStepItemChanges(before.steps, changes.steps);
  const outline = toOutline(before);
  const items: Identified[] = [...groups, ...steps];
  const ordered = toOrderedItems(outline, items, changes.order);
  const orderedIds = toIds(ordered);
  return toOrderedStepList({ groups, steps }, orderedIds);
}

function applyStepItemChanges(
  steps: IdentifiedStepRequest[],
  { added, changed, deletedIds }: StepItemChanges
): IdentifiedStepRequest[] {
  const fields = changed.map(({ startSoundChanges: _startSoundChanges, ...step }) => step);
  const changedSteps = applyItemChanges(steps, { added, changed: fields, deletedIds });
  const changedById = toItemsById(changed);
  return changedSteps.map(step => {
    const { startSoundChanges } = changedById.get(step.id) ?? {};
    return startSoundChanges === undefined ? step : withStartSoundChanges(step, startSoundChanges);
  });
}

function toGroupChanges(before: StepGroupRequest[], after: StepGroupRequest[]) {
  const unplacedBefore = before.map(toUnplaced);
  const unplacedAfter = after.map(toUnplaced);
  const changes = toItemChanges(unplacedBefore, unplacedAfter);
  const added = changes.added.map(({ parentGroupId, ...group }) =>
    parentGroupId == null ? { ...group, position: 0 } : { ...group, position: 0, parentGroupId }
  );
  return { ...changes, added };
}

function toStepItemChanges(before: StepList, after: StepList) {
  const settingsBefore = before.steps.map(toSettings);
  const settingsAfter = after.steps.map(toSettings);
  const { added, changed, deletedIds } = toItemChanges(settingsBefore, settingsAfter);
  const afterById = toItemsById(after.steps);
  const addedSteps = added.map(step => ({ ...step, ...afterById.get(step.id) }));
  const movedIds = toMovedStepIds(before, after);
  const beforeById = toItemsById(settingsBefore);
  const changedIds = toIds(changed);
  const onlyMoved = movedIds.filter(id => !changedIds.includes(id)).map(id => ({ id }));
  const changedSteps = [...changed, ...onlyMoved].map((edit): ChangedStep => {
    const stepBefore = beforeById.get(edit.id);
    const step = toChangedStep(edit, stepBefore);
    const progress = afterById.get(step.id)?.progress ?? freshProgress;
    return movedIds.includes(step.id) ? { ...step, progress } : step;
  });
  return { added: addedSteps, changed: changedSteps, deletedIds };
}

function toChangedStep(
  { startSounds, ...step }: ItemEdit<IdentifiedStepRequest>,
  before: IdentifiedStepRequest | undefined
): ChangedStep {
  if (startSounds === undefined) {
    return step;
  }

  const soundsBefore = toStartSounds({ id: step.id, startSounds: before?.startSounds });
  return { ...step, startSoundChanges: toStartSoundChanges(soundsBefore, startSounds) };
}

function toMovedStepIds(before: StepList, after: StepList): string[] {
  const beforeById = toItemsById(before.steps);
  const moved = after.steps.filter(step => {
    const previous = beforeById.get(step.id);

    if (previous === undefined) {
      return false;
    }

    const placeBefore = { groupId: previous.groupId, groups: before.groups };
    const placeAfter = { groupId: step.groupId, groups: after.groups };
    const isSameGroup = (previous.groupId ?? null) === (step.groupId ?? null);
    return !isSameGroup || !hasSameOuterGroup(placeBefore, placeAfter);
  });
  return toIds(moved);
}

function toOutline({ groups, steps }: StepList): Identified[] {
  return toStepTree(groups, steps).flatMap(toOutlineItems);
}

function toOutlineItems(item: StepTreeItem<StepGroupRequest, IdentifiedStepRequest>): Identified[] {
  return item.type === 'step' ? [item.step] : [item.group, ...item.items.flatMap(toOutlineItems)];
}

function toOrderedStepList({ groups, steps }: StepList, orderedIds: string[]): StepList {
  const groupsById = toItemsById(groups);
  const stepsById = toItemsById(steps);
  const entries = orderedIds.flatMap(
    (id): StepTreeEntry<StepGroupRequest, IdentifiedStepRequest>[] => {
      const group = groupsById.get(id);
      const step = stepsById.get(id);
      return [
        ...(group === undefined ? [] : [toGroupEntry(group, groupsById)]),
        ...(step === undefined ? [] : [toStepEntry(step, groupsById)]),
      ];
    }
  );
  const items = toNestedItems(entries);
  return toFlatSteps(items);
}

function toGroupEntry(group: StepGroupRequest, groupsById: Map<string, StepGroupRequest>) {
  const { parentGroupId, ...fields } = group;
  const isNested = parentGroupId != null && groupsById.has(parentGroupId);
  return { type: 'group' as const, group: isNested ? group : fields };
}

function toStepEntry(step: IdentifiedStepRequest, groupsById: Map<string, StepGroupRequest>) {
  const isGrouped = step.groupId != null && groupsById.has(step.groupId);
  return { type: 'step' as const, step: isGrouped ? step : { ...step, groupId: null } };
}

function toUnplaced({ id, name, loopCount, parentGroupId = null }: StepGroupRequest) {
  return { id, name, loopCount, parentGroupId };
}

function toSettings({ progress: _progress, ...settings }: IdentifiedStepRequest) {
  const { runsInBackground = defaultStepRunsInBackground } = settings;
  const announcesStart = isAnnouncementOn(settings.announcesStart);
  const startSounds = toStartSounds(settings);
  const music = toMusicSetting(settings.music);
  return { ...settings, runsInBackground, announcesStart, startSounds, music };
}
