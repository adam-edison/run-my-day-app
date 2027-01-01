import { type AreaMemory, emptyAreaMemory } from '@run-my-day/core/area-pages';

import type { AreaMemoryInterface } from '../../../src/navigation/area-memory.domain';

export class AreaMemoryFake implements AreaMemoryInterface {
  private memory: AreaMemory;

  constructor(memory: AreaMemory = emptyAreaMemory) {
    this.memory = memory;
  }

  read(): AreaMemory {
    return this.memory;
  }

  save(_userId: string, memory: AreaMemory): void {
    this.memory = memory;
  }

  forget(): void {
    this.memory = emptyAreaMemory;
  }
}
