import { vi } from 'vitest';

import {
  type Block,
  type BlockApiInterface,
  findNameRefusals,
  toBlockUpdate,
} from '../../../src/block/block';
import { createBlockEditorMachine } from '../../../src/block-editor/block-editor';
import { startOpenActor } from '../open-actor';

export async function startBlockEditor(block: Block, otherBlocks: Block[] = []) {
  let saved = block;
  const blockApi = {
    getBlock: vi.fn<BlockApiInterface['getBlock']>(async () => ({ type: 'loaded', block: saved })),
    saveBlock: vi.fn<BlockApiInterface['saveBlock']>(async request => {
      const result = toBlockUpdate(request, [saved, ...otherBlocks]);

      if (result.type === 'refused') {
        return { type: 'rejected', ...result.refusal };
      }

      saved = { ...saved, ...result.update };
      return { type: 'saved', block: saved };
    }),
    archiveBlock: vi.fn<BlockApiInterface['archiveBlock']>(async () => {
      saved = { ...saved, isArchived: true };
      return { type: 'saved', block: saved };
    }),
    restoreBlock: vi.fn<BlockApiInterface['restoreBlock']>(async () => {
      const [refusal] = findNameRefusals(otherBlocks, saved);

      if (refusal !== undefined) {
        return { type: 'rejected', ...refusal };
      }

      saved = { ...saved, isArchived: false };
      return { type: 'saved', block: saved };
    }),
  };
  const actor = await startOpenActor(createBlockEditorMachine(blockApi, block));
  return {
    actor,
    blockApi,
    readSaved: () => saved,
    changeElsewhere(change: Partial<Block>): void {
      saved = { ...saved, ...change };
    },
  };
}
