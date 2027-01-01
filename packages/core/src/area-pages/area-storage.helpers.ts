import { type AreaMemory, emptyAreaMemory, storedAreaMemorySchema } from './area-pages.domain';
import { withoutKeys } from './open-page.helpers';

export function toStoredAreaMemory(userId: string, { shown, areas }: AreaMemory): string {
  const entries = Object.entries(areas).map(([area, { list, pages }]) => [
    area,
    { list: list === null ? null : withoutKeys(list), pages: pages.map(withoutKeys) },
  ]);
  const storedAreas: unknown = Object.fromEntries(entries);
  return JSON.stringify({ userId, memory: { shown, areas: storedAreas } });
}

export function readStoredAreaMemory(userId: string, stored: string | null): AreaMemory {
  const value = parseText(stored);
  const result = storedAreaMemorySchema.safeParse(value);
  return result.success && result.data.userId === userId ? result.data.memory : emptyAreaMemory;
}

function parseText(text: string | null): unknown {
  try {
    return JSON.parse(text ?? '');
  } catch {
    return {};
  }
}
