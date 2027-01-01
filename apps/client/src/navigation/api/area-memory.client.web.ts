import {
  type AreaMemory,
  emptyAreaMemory,
  readStoredAreaMemory,
  toStoredAreaMemory,
} from '@run-my-day/core/area-pages';

import type { AreaMemoryInterface } from '../area-memory.domain';

const AREA_MEMORY_KEY = 'run-my-day-last-pages';

export class AreaMemoryClient implements AreaMemoryInterface {
  read(userId: string): AreaMemory {
    try {
      const stored = localStorage.getItem(AREA_MEMORY_KEY);
      return readStoredAreaMemory(userId, stored);
    } catch {
      return emptyAreaMemory;
    }
  }

  save(userId: string, memory: AreaMemory): void {
    try {
      const stored = toStoredAreaMemory(userId, memory);
      localStorage.setItem(AREA_MEMORY_KEY, stored);
    } catch {
      return;
    }
  }

  forget(): void {
    try {
      localStorage.removeItem(AREA_MEMORY_KEY);
    } catch {
      return;
    }
  }
}
