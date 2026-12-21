import { moveDraftItem, toMovePlaces } from '../../../src/task-editor/step-moves.helpers';
import { toTaskDraft } from './task-draft';

export function moveDown(
  draft: ReturnType<typeof toTaskDraft>,
  key: string,
  openGroupKeys: string[]
) {
  const { down } = toMovePlaces(draft, { key, openGroupKeys });
  return down === null ? draft : moveDraftItem(draft, key, down);
}

export function moveUp(
  draft: ReturnType<typeof toTaskDraft>,
  key: string,
  openGroupKeys: string[]
) {
  const { up } = toMovePlaces(draft, { key, openGroupKeys });
  return up === null ? draft : moveDraftItem(draft, key, up);
}
