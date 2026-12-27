import { compareListValues, toListValueKey } from './list-operators.helpers';

export function toListValues(values: string[]): string[] {
  const spellingCounts = new Map<string, Map<string, number>>();

  for (const value of values) {
    const key = toListValueKey(value);
    const counts = spellingCounts.get(key) ?? new Map<string, number>();
    counts.set(value, (counts.get(value) ?? 0) + 1);
    spellingCounts.set(key, counts);
  }

  const countsByKey = [...spellingCounts.values()];
  const spellings = countsByKey.map(toMostCommonSpelling);
  return spellings.sort(compareListValues);
}

export function toFoundListValues(values: string[], search: string): string[] {
  const trimmedSearch = search.trim();
  const text = toListValueKey(trimmedSearch);
  return values.filter(value => toListValueKey(value).includes(text));
}

export function toToggledListValues(values: string[], value: string): string[] {
  const key = toListValueKey(value);
  const otherValues = values.filter(item => toListValueKey(item) !== key);
  return otherValues.length === values.length ? [...values, value] : otherValues;
}

function toMostCommonSpelling(counts: Map<string, number>): string {
  const spellings = [...counts].sort(
    ([first, firstCount], [second, secondCount]) =>
      secondCount - firstCount || compareListValues(first, second)
  );
  return spellings[0]?.[0] ?? '';
}
