import {
  type Block,
  type BlockApiInterface,
  type BlockChangeRequest,
  type BlockIdRequest,
  type CreateBlockRequest,
  type CreateBlockResult,
  createBlockRequestSchema,
  findNameRefusals,
  type LoadBlockResult,
  type SaveBlockResult,
  type UpdateBlockRequest,
} from '@run-my-day/core/block';
import { applyBlockSave, type OutboxChange } from '@run-my-day/core/sync';

import { startCreation } from '../device-creation.helpers';
import type { DeviceClientInput, DeviceStoreInterface } from '../device-data.domain';

export class DeviceBlockClient implements BlockApiInterface {
  private readonly device: DeviceClientInput;

  constructor(device: DeviceClientInput) {
    this.device = device;
  }

  async listBlocks(signal: AbortSignal): Promise<Block[]> {
    const store = await this.openStore(signal);
    return store.readBlocks();
  }

  async createBlock(input: CreateBlockRequest): Promise<CreateBlockResult> {
    const parsed = createBlockRequestSchema.safeParse(input);

    if (!parsed.success) {
      return { type: 'rejected', rejection: 'invalidBlock' };
    }

    const { store, request, item } = await startCreation(this.device, parsed.data);
    const blocks = store.readBlocks();
    const [refusal] = findNameRefusals(blocks, item);

    if (refusal !== undefined) {
      return { type: 'rejected', ...refusal };
    }

    const block = { ...item, bufferMinutes: 0, isRepeating: false };
    const entry = { id: item.id, change: { type: 'createBlock' as const, request } };
    store.saveBlock(block, { entry, itemId: item.id });
    this.device.deviceLoader.queueChange();
    return { type: 'created', block };
  }

  async getBlock({ id }: BlockIdRequest, signal: AbortSignal): Promise<LoadBlockResult> {
    const store = await this.openStore(signal);
    const block = store.readBlocks().find(saved => saved.id === id);
    return block === undefined
      ? { type: 'rejected', rejection: 'notFound' }
      : { type: 'loaded', block };
  }

  async saveBlock(request: UpdateBlockRequest, signal: AbortSignal): Promise<SaveBlockResult> {
    const store = await this.openStore(signal);
    const blocks = store.readBlocks();
    const result = applyBlockSave(request, blocks);

    if (result.type === 'rejected') {
      return { type: 'rejected', ...result.refusal };
    }

    return this.keep(store, result.block, { type: 'updateBlock', request });
  }

  async archiveBlock({ id }: BlockChangeRequest, signal: AbortSignal): Promise<SaveBlockResult> {
    const store = await this.openStore(signal);
    const before = store.readBlocks().find(saved => saved.id === id);

    if (before === undefined) {
      return { type: 'rejected', rejection: 'notFound' };
    }

    const block = { ...before, isArchived: true };
    return this.keep(store, block, { type: 'archiveBlock', request: { id } });
  }

  async restoreBlock({ id }: BlockChangeRequest, signal: AbortSignal): Promise<SaveBlockResult> {
    const store = await this.openStore(signal);
    const blocks = store.readBlocks();
    const before = blocks.find(saved => saved.id === id);

    if (before === undefined) {
      return { type: 'rejected', rejection: 'notFound' };
    }

    const [refusal] = findNameRefusals(blocks, before);

    if (refusal !== undefined) {
      return { type: 'rejected', ...refusal };
    }

    const block = { ...before, isArchived: false };
    return this.keep(store, block, { type: 'restoreBlock', request: { id } });
  }

  private keep(store: DeviceStoreInterface, block: Block, change: OutboxChange): SaveBlockResult {
    const entry = { id: this.device.ids.createId(), change };
    store.saveBlock(block, { entry, itemId: block.id });
    this.device.deviceLoader.queueChange();
    return { type: 'saved', block };
  }

  private async openStore(signal: AbortSignal): Promise<DeviceStoreInterface> {
    const { store } = await this.device.deviceLoader.whenLoaded(signal);

    if (!store.hasLoadedBlocks()) {
      throw new Error('This device has no copy of the blocks yet');
    }

    return store;
  }
}
