import {
  readMessageBlocks,
  readMessageParts,
  type MessageBlock,
  type MessagePart,
} from '../message-text.domain';
import { make } from './elements';

const TEXT_TAGS = { paragraph: 'p', heading: 'h3', quote: 'blockquote' } as const;

export function formatMessage(text: string): HTMLElement[] {
  return readMessageBlocks(text).map(makeBlock);
}

function makeBlock(block: MessageBlock): HTMLElement {
  if (block.kind === 'code') {
    return make('pre', { tabindex: '0' }, block.text);
  }

  if (block.kind === 'bullets') {
    return make('ul', {}, ...makeItems(block.items));
  }

  if (block.kind === 'numbers') {
    return make('ol', { start: String(block.start) }, ...makeItems(block.items));
  }

  return make(TEXT_TAGS[block.kind], {}, ...formatParts(block.text));
}

function makeItems(items: string[]): HTMLElement[] {
  return items.map(item => make('li', {}, ...formatParts(item)));
}

function formatParts(text: string): (Node | string)[] {
  return readMessageParts(text).map(makePart);
}

function makePart(part: MessagePart): Node | string {
  if (part.kind === 'link') {
    return make('a', { href: part.address, target: '_blank', rel: 'noopener' }, part.text);
  }

  if (part.kind === 'code') {
    return make('code', {}, part.text);
  }

  return part.kind === 'bold' ? make('strong', {}, ...formatParts(part.text)) : part.text;
}
