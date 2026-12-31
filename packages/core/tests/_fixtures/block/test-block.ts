import type { Block } from '../../../src/block/block';

export function toTestBlock(name: string, fields: Partial<Block> = {}): Block {
  return {
    id: crypto.randomUUID(),
    createdAt: '2026-12-27T08:00:00.000Z',
    name,
    isArchived: false,
    bufferMinutes: 0,
    isRepeating: false,
    entries: [],
    ...fields,
  };
}
