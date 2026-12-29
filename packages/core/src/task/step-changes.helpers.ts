import type { Identified } from '../change/item-changes.domain';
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
import { isAnnouncementOn } from './announcement-setting.helpers';
import type { IdentifiedStepRequest, StepChanges, StepList } from './step-changes.domain';
import { toPlacedGroups } from './step-group-rules.helpers';
import { defaultStepRunsInBackground } from './step-limits.domain';
import { freshProgress } from './step-loops.helpers';
import type { StepGroupRequest } from './step-request.domain';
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
    groupId,
  }));
  return { groups, steps: stepRequests };
}

export function toStepChanges(before: StepList, after: StepList): StepChanges {
  const groups = toGroupChanges(before.groups, after.groups);
  const steps = toStepItemChanges(before.steps, after.steps);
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
  const steps = applyItemChanges(before.steps, changes.steps);
  const outline = toOutline(before);
  const items: Identified[] = [...groups, ...steps];
  const ordered = toOrderedItems(outline, items, changes.order);
  const orderedIds = toIds(ordered);
  return toOrderedStepList({ groups, steps }, orderedIds);
}

function toGroupChanges(before: StepGroupRequest[], after: StepGroupRequest[]) {
  const unplacedBefore = before.map(toUnplaced);
  const unplacedAfter = after.map(toUnplaced);
  const changes = toItemChanges(unplacedBefore, unplacedAfter);
  return { ...changes, added: changes.added.map(group => ({ ...group, position: 0 })) };
}

function toStepItemChanges(before: IdentifiedStepRequest[], after: IdentifiedStepRequest[]) {
  const settingsBefore = before.map(toSettings);
  const settingsAfter = after.map(toSettings);
  const { added, changed, deletedIds } = toItemChanges(settingsBefore, settingsAfter);
  const afterById = toItemsById(after);
  const addedSteps = added.map(step => ({ ...step, ...afterById.get(step.id) }));
  const changedSteps = changed.map(step => {
    const progress = afterById.get(step.id)?.progress ?? freshProgress;
    return 'groupId' in step ? { ...step, progress } : step;
  });
  return { added: addedSteps, changed: changedSteps, deletedIds };
}

function toOutline({ groups, steps }: StepList): Identified[] {
  const placed = toPlacedGroups(groups, steps);
  const outline = steps.flatMap((step, index): Identified[] => {
    const starting = placed.filter(group => group.position === index);
    return [...starting, step];
  });
  const last = placed.filter(group => group.position >= steps.length);
  return [...outline, ...last];
}

function toOrderedStepList({ groups, steps }: StepList, orderedIds: string[]): StepList {
  const groupIds = toIds(groups);
  const ordered = orderedIds.flatMap(id => steps.filter(step => step.id === id));
  const placedSteps = ordered.map(step =>
    groupIds.includes(step.groupId ?? '') ? step : { ...step, groupId: null }
  );
  const list: StepList = { groups: [], steps: [] };

  for (const id of orderedIds) {
    const own = placedSteps.filter(step => step.id === id && step.groupId === null);
    const inGroup = placedSteps.filter(step => step.groupId === id);
    const starting = groups.filter(group => group.id === id);
    const position = list.steps.length;
    list.groups.push(...starting.map(group => ({ ...group, position })));
    list.steps.push(...own, ...inGroup);
  }

  return list;
}

function toUnplaced({ id, name, loopCount }: StepGroupRequest) {
  return { id, name, loopCount };
}

function toSettings({ progress: _progress, ...settings }: IdentifiedStepRequest) {
  const { runsInBackground = defaultStepRunsInBackground } = settings;
  const announcesStart = isAnnouncementOn(settings.announcesStart);
  return { ...settings, runsInBackground, announcesStart };
}
