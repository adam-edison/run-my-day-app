import { type StepDraft, type StepGroupDraft, toStepListRows } from '@run-my-day/core/task-editor';

import { toRowDrag } from '../../../src/task/step-drag-rows.helpers';
import { toDropSpot } from '../../../src/task/step-drop.helpers';

interface DraggedStep {
  steps: StepDraft[];
  groups: StepGroupDraft[];
  openGroupKeys: string[];
  key: string;
}

export function toStep(key: string, groupId: string | null): StepDraft {
  return {
    key,
    title: key,
    estimateSeconds: 60,
    loopCount: 1,
    waitForDone: false,
    status: 'ready',
    timeSpentSeconds: null,
    finishedRounds: 0,
    finishedLoops: 0,
    groupId,
  };
}

export function toPlaceAt(
  { steps, groups, openGroupKeys, key }: DraggedStep,
  distance: number
): string {
  const rows = toStepListRows({ groups, steps }, openGroupKeys);
  const drag = toRowDrag(rows, { groups, steps }, key);
  const { index, group, isLast } = toDropSpot(drag, distance);

  if (!group.isAllowed) {
    return 'not allowed';
  }

  const above = drag.others[index - 1]?.key ?? 'nothing';
  const place = isLast ? 'last' : `below ${above}`;
  return `${place}, in ${group.groupKey ?? 'no group'}`;
}

export function toPlacesOnTheWay(
  dragged: DraggedStep,
  lastDistance: number
): { place: string; pixels: number }[] {
  const direction = Math.sign(lastDistance);
  const places: { place: string; pixels: number }[] = [];

  for (let pixel = 0; pixel <= Math.abs(lastDistance); pixel += 1) {
    const place = toPlaceAt(dragged, pixel * direction);
    const latest = places.at(-1);

    if (latest?.place === place) {
      latest.pixels += 1;
    } else {
      places.push({ place, pixels: 1 });
    }
  }

  return places;
}
