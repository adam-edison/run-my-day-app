import { type AreaMemory, emptyAreaMemory } from '@run-my-day/core/area-pages';

import type { AreaMemoryInterface } from '../area-memory.domain';

export class AreaMemoryClient implements AreaMemoryInterface {
  read(): AreaMemory {
    return emptyAreaMemory;
  }

  save(): void {}

  forget(): void {}
}
