import type {
  FoundLabel,
  FoundLabelsInput,
  Label,
  LabelKind,
  LabelRow,
  LabelRowsInput,
  SavedTaskLabels,
  TaskLabelNames,
} from './label.domain';

export function toComparedName(name: string): string {
  return name.trim().normalize('NFC').toLocaleLowerCase();
}

export function toNestedLabels(labels: Label[], parentId: string): Label[] {
  return labels.filter(label => label.parentId === parentId);
}

export function toLabelLevel(labels: Label[], id: string): number {
  return toAncestors(labels, id).length + 1;
}

export function toLabelHeight(labels: Label[], id: string): number {
  const heights = toNestedLabels(labels, id).map(nested => toLabelHeight(labels, nested.id));
  return Math.max(0, ...heights) + 1;
}

export function toFamilyIds(labels: Label[], id: string): string[] {
  const nestedIds = toNestedLabels(labels, id).flatMap(nested => toFamilyIds(labels, nested.id));
  return [id, ...nestedIds];
}

export function toLabelRows({ labels, kind, collapsedIds }: LabelRowsInput): LabelRow[] {
  const ofKind = labels.filter(label => label.kind === kind);
  return toRowsUnder(ofKind, collapsedIds, { parentId: null, level: 1 });
}

export function toOrderedLabels(labels: Label[], kind: LabelKind): Label[] {
  const rows = toLabelRows({ labels, kind, collapsedIds: [] });
  return rows.map(row => row.label);
}

export function toLabelPath(labels: Label[], id: string): string {
  const ancestors = toAncestors(labels, id);
  return ancestors.map(({ name }) => name).join(' › ');
}

export function hasLabelName(labels: Label[], kind: LabelKind, name: string): boolean {
  const compared = toComparedName(name);
  return labels.some(label => label.kind === kind && toComparedName(label.name) === compared);
}

export function toChosenLabels(labels: Label[], ids: readonly string[]): Label[] {
  const categories = toOrderedLabels(labels, 'category');
  const tags = toOrderedLabels(labels, 'tag');
  return [...categories, ...tags].filter(label => ids.includes(label.id));
}

export function toFoundLabels({ labels, kind, search }: FoundLabelsInput): FoundLabel[] {
  const text = toComparedName(search);
  const ordered = toOrderedLabels(labels, kind);
  const found = ordered.filter(({ name }) => toComparedName(name).includes(text));
  return found.map(label => ({ label, path: toLabelPath(labels, label.id) }));
}

export function toTaskLabelNames(
  labels: Label[],
  { categoryId, tagIds = [] }: SavedTaskLabels
): TaskLabelNames {
  const category = labels.find(label => label.id === categoryId);
  const tags = toOrderedLabels(labels, 'tag').filter(label => tagIds.includes(label.id));
  return { category: category?.name ?? null, tags: tags.map(tag => toRecordedName(labels, tag)) };
}

function toRecordedName(labels: Label[], { id, name }: Label): string {
  const others = labels.filter(label => label.id !== id);
  const path = toLabelPath(labels, id);
  return path !== '' && hasLabelName(others, 'tag', name) ? `${path} › ${name}` : name;
}

function toRowsUnder(
  labels: Label[],
  collapsedIds: readonly string[],
  { parentId, level }: { parentId: string | null; level: number }
): LabelRow[] {
  const siblings = labels.filter(label => label.parentId === parentId);
  return siblings.flatMap(label => {
    const hasNested = toNestedLabels(labels, label.id).length > 0;
    const isCollapsed = hasNested && collapsedIds.includes(label.id);
    const place = { parentId: label.id, level: level + 1 };
    const nested = isCollapsed ? [] : toRowsUnder(labels, collapsedIds, place);
    return [{ label, level, hasNested, isCollapsed }, ...nested];
  });
}

function toAncestors(labels: Label[], id: string): Label[] {
  const label = labels.find(item => item.id === id);
  const parent = labels.find(item => item.id === label?.parentId);
  return parent === undefined ? [] : [...toAncestors(labels, parent.id), parent];
}
