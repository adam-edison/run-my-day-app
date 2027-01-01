import type { AreaMemory } from '@run-my-day/core/area-pages';

export interface AreaMemoryInterface {
  read(userId: string): AreaMemory;
  save(userId: string, memory: AreaMemory): void;
  forget(): void;
}
