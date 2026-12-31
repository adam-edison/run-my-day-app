import { toItemKey, toItemKeys, toItemPath, toStepItems } from './step-items.helpers';
import type { StepListDraft } from './step-list-rows.domain';

export function toggleStepKey(draft: StepListDraft, selectedKeys: string[], key: string): string[] {
  const items = toStepItems(draft);
  const path = toItemPath(items, key);
  const itemKeys = path.slice(-1).flatMap(toItemKeys);

  if (!selectedKeys.includes(key)) {
    return [...new Set([...selectedKeys, ...itemKeys])];
  }

  const removedKeys = [...path.map(toItemKey), ...itemKeys];
  return selectedKeys.filter(selectedKey => !removedKeys.includes(selectedKey));
}

export function toAllKeys(draft: StepListDraft): string[] {
  const groupKeys = draft.groups.map(group => group.key);
  return [...groupKeys, ...draft.steps.map(step => step.key)];
}
