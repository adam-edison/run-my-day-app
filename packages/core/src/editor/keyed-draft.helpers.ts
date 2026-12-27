import type { KeyedDraft } from './editor.domain';

export function moveKeyedDraft<Draft extends KeyedDraft>(
  drafts: Draft[],
  key: string,
  toIndex: number
): Draft[] {
  const draft = drafts.find(candidate => candidate.key === key);
  const isInRange = toIndex >= 0 && toIndex < drafts.length;

  if (draft === undefined || !isInRange) {
    return drafts;
  }

  const remaining = drafts.filter(candidate => candidate.key !== key);
  return [...remaining.slice(0, toIndex), draft, ...remaining.slice(toIndex)];
}

export function toggleKey(keys: string[], toggledKey: string): string[] {
  return keys.includes(toggledKey) ? keys.filter(key => key !== toggledKey) : [...keys, toggledKey];
}

export function removeKeyedDrafts<Draft extends KeyedDraft>(
  drafts: Draft[],
  keys: string[]
): Draft[] {
  return drafts.filter(draft => !keys.includes(draft.key));
}
