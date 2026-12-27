import type { NoteBlock, NoteHeader, NoteHeading } from './task-notes.domain';

export function nestUnderHeadings(blocks: NoteBlock[]): NoteBlock[] {
  const top: NoteBlock[] = [];
  const openHeadings: NoteHeading[] = [];

  for (const block of blocks) {
    if (block.type !== 'heading') {
      const siblings = openHeadings.at(-1)?.blocks ?? top;
      siblings.push(block);
      continue;
    }

    while ((openHeadings.at(-1)?.level ?? 0) >= block.level) {
      openHeadings.pop();
    }

    const siblings = openHeadings.at(-1)?.blocks ?? top;
    siblings.push(block);
    openHeadings.push(block);
  }

  return top;
}

export function toNoteHeaders(blocks: NoteBlock[]): NoteHeader[] {
  return blocks.flatMap(block => {
    const inside = toInnerBlocks(block);
    const headersInside = toNoteHeaders(inside);

    if (block.type !== 'heading') {
      return headersInside;
    }

    return [{ key: block.key, isEmpty: inside.length === 0 }, ...headersInside];
  });
}

function toInnerBlocks(block: NoteBlock): NoteBlock[] {
  if (block.type === 'list') {
    return block.items.flat();
  }

  return block.type === 'heading' || block.type === 'quote' ? block.blocks : [];
}
