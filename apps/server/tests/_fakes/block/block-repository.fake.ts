import { randomUUID } from 'node:crypto';

import type { Block, BlockIdRequest, BlockUpdate } from '@run-my-day/core/block';

import type { BlockRepositoryInterface, NewBlock } from '../../../src/block/block.domain';
import { BlockNotFoundError } from '../../../src/block/block.error';

export class BlockRepositoryFake implements BlockRepositoryInterface {
  private readonly blocksByUser = new Map<string, Block[]>();

  async createBlock({ name, operationId, userId }: NewBlock): Promise<Block> {
    const block: Block = {
      id: operationId ?? randomUUID(),
      createdAt: new Date().toISOString(),
      name,
      isArchived: false,
      bufferMinutes: 0,
      isRepeating: false,
      announcesStart: true,
      announcesOverbooked: true,
      announcesWarning: true,
      announcesEnd: true,
      warningSeconds: 300,
      entries: [],
    };
    const blocks = this.blocksByUser.get(userId) ?? [];
    this.blocksByUser.set(userId, [...blocks, block]);
    return structuredClone(block);
  }

  async findBlocks(userId: string): Promise<Block[]> {
    return structuredClone(this.blocksByUser.get(userId) ?? []);
  }

  async getBlock({ id }: BlockIdRequest, userId: string): Promise<Block> {
    return structuredClone(this.requireBlock(id, userId));
  }

  async lockBlocks(): Promise<void> {}

  async updateBlock({ id, ...fields }: BlockUpdate, userId: string): Promise<void> {
    Object.assign(this.requireBlock(id, userId), structuredClone(fields));
  }

  async setArchived({ id }: BlockIdRequest, isArchived: boolean, userId: string): Promise<void> {
    this.requireBlock(id, userId).isArchived = isArchived;
  }

  private requireBlock(id: string, userId: string): Block {
    const block = this.blocksByUser.get(userId)?.find(saved => saved.id === id);

    if (block === undefined) {
      throw new BlockNotFoundError();
    }

    return block;
  }
}
