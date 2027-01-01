import { applyEntryListChanges } from '../change/item-changes.helpers';
import { toBlockAnnouncements } from './block-announcements.helpers';
import { findNameRefusals } from './block-name.helpers';
import type { Block, BlockUpdateResult, UpdateBlockRequest } from './block.domain';

export function toBlockUpdate(request: UpdateBlockRequest, blocks: Block[]): BlockUpdateResult {
  const saved = blocks.find(block => block.id === request.id);

  if (saved === undefined) {
    return { type: 'refused', refusal: { rejection: 'notFound' } };
  }

  if (saved.isArchived) {
    return { type: 'refused', refusal: { rejection: 'blockLocked' } };
  }

  const { id, name = saved.name, entryChanges } = request;
  const [refusal] = name === saved.name ? [] : findNameRefusals(blocks, { id, name });

  if (refusal !== undefined) {
    return { type: 'refused', refusal };
  }

  const { bufferMinutes = saved.bufferMinutes, isRepeating = saved.isRepeating } = request;
  const entries =
    entryChanges === undefined ? saved.entries : applyEntryListChanges(saved.entries, entryChanges);
  const announcements = toBlockAnnouncements({ ...saved, ...request });
  return {
    type: 'update',
    update: { id, name, bufferMinutes, isRepeating, ...announcements, entries },
  };
}
