import { applyEntryListChanges } from '../change/item-changes.helpers';
import { findNameRefusals } from './block-name.helpers';
import type {
  Block,
  BlockEntry,
  BlockEntryChanges,
  BlockUpdateResult,
  UpdateBlockRequest,
} from './block.domain';

export function toBlockUpdate(request: UpdateBlockRequest, blocks: Block[]): BlockUpdateResult {
  const saved = blocks.find(block => block.id === request.id);

  if (saved === undefined) {
    return { type: 'refused', refusal: { rejection: 'notFound' } };
  }

  if (saved.isArchived) {
    return { type: 'refused', refusal: { rejection: 'blockLocked' } };
  }

  const { id, name = saved.name, entryChanges } = request;
  const [refusal] = findNameRefusals(blocks, { id, name });

  if (refusal !== undefined) {
    return { type: 'refused', refusal };
  }

  const { bufferMinutes = saved.bufferMinutes, isRepeating = saved.isRepeating } = request;
  const entries =
    entryChanges === undefined ? saved.entries : toChangedEntries(saved.entries, entryChanges);
  return { type: 'update', update: { id, name, bufferMinutes, isRepeating, entries } };
}

function toChangedEntries(saved: BlockEntry[], entryChanges: BlockEntryChanges): BlockEntry[] {
  const entries = [...saved, ...entryChanges.added];
  const views = entries.filter(entry => 'taskViewId' in entry);
  const viewIds = views.map(entry => entry.id);
  const changed = entryChanges.changed.filter(({ id }) => viewIds.includes(id));
  return applyEntryListChanges(saved, { ...entryChanges, changed });
}
