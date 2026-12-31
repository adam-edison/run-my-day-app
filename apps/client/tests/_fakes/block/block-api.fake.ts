import {
  type Block,
  type BlockApiInterface,
  type BlockIdRequest,
  type CreateBlockRequest,
  type CreateBlockResult,
  findNameRefusals,
  type LoadBlockResult,
  type SaveBlockResult,
  type UpdateBlockRequest,
} from '@run-my-day/core/block';
import { applyBlockSave } from '@run-my-day/core/sync';

const notFound = { type: 'rejected', rejection: 'notFound' } as const;

export class BlockApiFake implements BlockApiInterface {
  private blocks: Block[];
  private nextId = 1;

  constructor(blocks: readonly Block[] = []) {
    this.blocks = structuredClone([...blocks]);
  }

  get savedBlocks(): Block[] {
    return structuredClone(this.blocks);
  }

  async listBlocks(): Promise<Block[]> {
    return this.savedBlocks;
  }

  async createBlock({ name, operationId }: CreateBlockRequest): Promise<CreateBlockResult> {
    const [refusal] = findNameRefusals(this.blocks, { name });

    if (refusal !== undefined) {
      return { type: 'rejected', ...refusal };
    }

    const block: Block = {
      id: operationId ?? `block-${this.nextId}`,
      createdAt: '2026-12-27T08:00:00.000Z',
      name: name.trim(),
      isArchived: false,
      bufferMinutes: 0,
      isRepeating: false,
      entries: [],
    };
    this.nextId += 1;
    this.blocks.push(block);
    return { type: 'created', block: structuredClone(block) };
  }

  async getBlock({ id }: BlockIdRequest): Promise<LoadBlockResult> {
    const block = this.savedBlocks.find(saved => saved.id === id);
    return block === undefined ? notFound : { type: 'loaded', block };
  }

  async saveBlock({
    changeId: _changeId,
    ...request
  }: UpdateBlockRequest): Promise<SaveBlockResult> {
    const result = applyBlockSave(request, this.blocks);
    return result.type === 'rejected'
      ? { type: 'rejected', ...result.refusal }
      : this.keep(result.block);
  }

  async archiveBlock({ id }: BlockIdRequest): Promise<SaveBlockResult> {
    const saved = this.blocks.find(block => block.id === id);
    return saved === undefined ? notFound : this.keep({ ...saved, isArchived: true });
  }

  async restoreBlock({ id }: BlockIdRequest): Promise<SaveBlockResult> {
    const saved = this.blocks.find(block => block.id === id);

    if (saved === undefined) {
      return notFound;
    }

    const [refusal] = findNameRefusals(this.blocks, saved);
    return refusal === undefined
      ? this.keep({ ...saved, isArchived: false })
      : { type: 'rejected', ...refusal };
  }

  private keep(block: Block): SaveBlockResult {
    this.blocks = this.blocks.map(saved => (saved.id === block.id ? block : saved));
    return { type: 'saved', block: structuredClone(block) };
  }
}
