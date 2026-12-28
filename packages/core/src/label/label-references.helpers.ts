import type { ListCondition, ListFilterItem, ListGroup } from '../list-query/list-query.domain';
import { toFamilyIds } from './label-tree.helpers';
import type {
  Label,
  LabelReplacement,
  SavedTaskLabels,
  TagChanges,
  TaskLabels,
} from './label.domain';

const labelProperties = ['category', 'tags'];

export function toTaskLabels({ categoryId, tagIds }: SavedTaskLabels): TaskLabels {
  return { categoryId: categoryId ?? null, tagIds: tagIds ?? [] };
}

export function toTagIds(ids: string[]): string[] {
  const unique = new Set(ids);
  return [...unique].sort();
}

export function applyTagChanges(tagIds: string[], { addedIds, removedIds }: TagChanges): string[] {
  const kept = tagIds.filter(id => !removedIds.includes(id));
  return toTagIds([...kept, ...addedIds]);
}

export function toTagChanges(before: string[], after: string[]): TagChanges {
  const addedIds = after.filter(id => !before.includes(id));
  const removedIds = before.filter(id => !after.includes(id));
  return { addedIds, removedIds };
}

export function hasTagChanges({ addedIds, removedIds }: TagChanges): boolean {
  return addedIds.length + removedIds.length > 0;
}

export function toReplacedIds(ids: string[], replacements: LabelReplacement[]): string[] {
  const replaced = replacements.reduce<string[]>(
    (current, { id, newId }) =>
      current.flatMap(currentId => {
        const newIds = newId === null ? [] : [newId];
        return currentId === id ? newIds : [currentId];
      }),
    ids
  );
  return [...new Set(replaced)];
}

export function withReplacedLabels<Labels extends SavedTaskLabels>(
  labels: Labels,
  replacements: LabelReplacement[]
): Labels {
  const { categoryId, tagIds } = toTaskLabels(labels);
  const isUsed = replacements.some(({ id }) => id === categoryId || tagIds.includes(id));

  if (!isUsed) {
    return labels;
  }

  const newTagIds = toReplacedIds(tagIds, replacements);
  const categoryIds = categoryId === null ? [] : [categoryId];
  const [newCategoryId = null] = toReplacedIds(categoryIds, replacements);
  return {
    ...labels,
    categoryId: newCategoryId,
    tagIds: toTagIds(newTagIds),
  };
}

export function withReplacedFilterLabels<Property extends string>(
  filter: ListGroup<Property>,
  replacements: LabelReplacement[]
): ListGroup<Property> {
  const conditions = filter.conditions.flatMap(item => toReplacedItems(item, replacements));
  return { ...filter, conditions };
}

export function toFilterLabelIds<Property extends string>(filter: ListGroup<Property>): string[] {
  return filter.conditions.flatMap(item => {
    if (item.type === 'group') {
      return toFilterLabelIds(item);
    }

    const isLabelList = labelProperties.includes(item.property) && Array.isArray(item.value);
    return isLabelList ? (item.value as string[]) : [];
  });
}

export function withNestedTags<Property extends string>(
  filter: ListGroup<Property>,
  labels: Label[]
): ListGroup<Property> {
  const conditions = filter.conditions.map(item => {
    if (item.type === 'group') {
      return withNestedTags(item, labels);
    }

    const isTagList = item.property === 'tags' && Array.isArray(item.value);
    return isTagList ? { ...item, value: toFamilies(item.value as string[], labels) } : item;
  });
  return { ...filter, conditions };
}

function toFamilies(ids: string[], labels: Label[]): string[] {
  const families = ids.flatMap(id => toFamilyIds(labels, id));
  return [...new Set(families)];
}

function toReplacedItems<Property extends string>(
  item: ListFilterItem<Property>,
  replacements: LabelReplacement[]
): ListFilterItem<Property>[] {
  if (item.type === 'group') {
    const group = withReplacedFilterLabels(item, replacements);
    const isEmptied = group.conditions.length === 0 && item.conditions.length > 0;
    return isEmptied ? [] : [group];
  }

  const isLabelList = labelProperties.includes(item.property) && Array.isArray(item.value);
  return isLabelList ? toReplacedConditions(item, replacements) : [item];
}

function toReplacedConditions<Property extends string>(
  condition: ListCondition<Property>,
  replacements: LabelReplacement[]
): ListCondition<Property>[] {
  const ids = toReplacedIds(condition.value as string[], replacements);
  return ids.length === 0 ? [] : [{ ...condition, value: ids }];
}
