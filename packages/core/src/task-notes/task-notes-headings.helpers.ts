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
    return block.type === 'heading' ? [toNoteHeader(block), ...headersInside] : headersInside;
  });
}

function toNoteHeader({ key, level, spans, blocks }: NoteHeading): NoteHeader {
  const text = spans.map(span => span.text).join('');
  return {
    key,
    name: `${level} ${text}`,
    isEmpty: blocks.length === 0,
    imagePaths: toImagePaths(blocks),
  };
}

function toImagePaths(blocks: NoteBlock[]): string[] {
  return blocks.flatMap(block => {
    const inside = toInnerBlocks(block);
    return block.type === 'image' ? [block.path] : toImagePaths(inside);
  });
}

function toInnerBlocks(block: NoteBlock): NoteBlock[] {
  if (block.type === 'list') {
    return block.items.flat();
  }

  return block.type === 'heading' || block.type === 'quote' ? block.blocks : [];
}
