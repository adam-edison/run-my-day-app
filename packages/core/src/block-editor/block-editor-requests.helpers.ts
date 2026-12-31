import type { BlockIdRequest, UpdateBlockRequest } from '../block/block.domain';
import { fromAttempt } from '../screen/attempt.helpers';
import type {
  BlockArchiveChange,
  BlockEditorApiInterface,
  BlockEditorEvent,
} from './block-editor.domain';

export function createBlockEditorRequests(blockApi: BlockEditorApiInterface) {
  return {
    loadBlock: fromAttempt<BlockEditorEvent, BlockIdRequest>(async (request, signal) => {
      try {
        const result = await blockApi.getBlock(request, signal);
        return result.type === 'loaded' ? result : { type: 'loadRefused', problem: result };
      } catch {
        return { type: 'loadFailed' };
      }
    }),
    refreshBlock: fromAttempt<BlockEditorEvent, BlockIdRequest>(async (request, signal) => {
      try {
        const result = await blockApi.getBlock(request, signal);
        return result.type === 'loaded'
          ? { type: 'itemRefreshed', block: result.block }
          : { type: 'refreshFailed' };
      } catch {
        return { type: 'refreshFailed' };
      }
    }),
    saveBlock: fromAttempt<BlockEditorEvent, UpdateBlockRequest>(async (request, signal) => {
      try {
        const result = await blockApi.saveBlock(request, signal);
        return result.type === 'saved' ? result : { type: 'saveRefused', problem: result };
      } catch {
        return { type: 'saveUnconfirmed' };
      }
    }),
    archiveBlock: fromAttempt<BlockEditorEvent, BlockIdRequest>((request, signal) => {
      const answer = blockApi.archiveBlock(request, signal);
      return toArchiveEvent('archive', answer);
    }),
    restoreBlock: fromAttempt<BlockEditorEvent, BlockIdRequest>((request, signal) => {
      const answer = blockApi.restoreBlock(request, signal);
      return toArchiveEvent('restore', answer);
    }),
  };
}

async function toArchiveEvent(
  change: BlockArchiveChange,
  answer: ReturnType<BlockEditorApiInterface['archiveBlock']>
): Promise<BlockEditorEvent> {
  try {
    const result = await answer;
    return result.type === 'saved'
      ? { type: 'archiveSaved', change }
      : { type: 'archiveRefused', problem: result };
  } catch {
    return { type: 'archiveUnconfirmed', change };
  }
}
