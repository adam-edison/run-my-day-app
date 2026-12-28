import type { Block } from './block.domain';

const nameOrder = new Intl.Collator();

export function toActiveBlocks(blocks: Block[]): Block[] {
  const active = blocks.filter(block => !block.isArchived);
  return active.sort(compareNames);
}

export function toArchivedBlocks(blocks: Block[]): Block[] {
  const archived = blocks.filter(block => block.isArchived);
  return archived.sort(compareNames);
}

export function toBlocksWithView(blocks: Block[], taskViewId: string): Block[] {
  const active = toActiveBlocks(blocks);
  return active.filter(({ entries }) =>
    entries.some(entry => 'taskViewId' in entry && entry.taskViewId === taskViewId)
  );
}

export function withoutTaskView(block: Block, taskViewId: string): Block {
  const entries = block.entries.filter(
    entry => !('taskViewId' in entry) || entry.taskViewId !== taskViewId
  );
  return { ...block, entries };
}

export function withKnownViews(block: Block, taskViewIds: string[]): Block {
  const entries = block.entries.filter(
    entry =>
      !('taskViewId' in entry) ||
      entry.taskViewId === null ||
      taskViewIds.includes(entry.taskViewId)
  );
  return { ...block, entries };
}

export function toFoundBlocks(blocks: Block[], search: string): Block[] {
  const text = toSearchedText(search).trim();
  return blocks.filter(({ name }) => toSearchedText(name).includes(text));
}

function toSearchedText(text: string): string {
  return text.normalize('NFC').toLocaleLowerCase();
}

function compareNames(first: Block, second: Block): number {
  return (
    nameOrder.compare(first.name, second.name) ||
    nameOrder.compare(first.createdAt, second.createdAt) ||
    nameOrder.compare(first.id, second.id)
  );
}
