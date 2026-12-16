export function toSortedJson(value: unknown): string {
  return JSON.stringify(value, (_key, part: unknown) => sortObjectKeys(part));
}

function sortObjectKeys(part: unknown): unknown {
  if (part === null || typeof part !== 'object' || Array.isArray(part)) {
    return part;
  }

  const entries = Object.entries(part);
  const sorted = entries.sort(([first], [second]) => first.localeCompare(second));
  return Object.fromEntries(sorted);
}
