import type { NoteBlock } from './task-notes.domain';
import { toNoteBlocks } from './task-notes.helpers';

export function toNotesFirstLine(notes: string): string {
  for (const line of notes.split('\n')) {
    const blocks = toNoteBlocks(line);
    const text = toBlocksText(blocks);

    if (text !== '') {
      return text;
    }
  }

  return '';
}

function toBlocksText(blocks: NoteBlock[]): string {
  return blocks.map(toBlockText).join(' ').trim();
}

function toBlockText(block: NoteBlock): string {
  if (block.type === 'heading' || block.type === 'paragraph') {
    return block.spans.map(span => span.text).join('');
  }

  if (block.type === 'list') {
    return block.items.map(toBlocksText).join(' ');
  }

  if (block.type === 'quote') {
    return toBlocksText(block.blocks);
  }

  if (block.type === 'code') {
    return block.text;
  }

  if (block.type === 'image') {
    return block.altText || 'Image';
  }

  return block.type === 'section' ? block.summary : '';
}
