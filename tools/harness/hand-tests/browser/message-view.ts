import {
  readMessageBlocks,
  readMessageParts,
  type MessageBlock,
  type MessagePart,
} from '../message-text.domain';
import type { StreamQuestion } from '../hand-test.domain';
import { make } from './elements';
import { MessagePictures } from './message-pictures';

const TEXT_TAGS = { paragraph: 'p', heading: 'h3', quote: 'blockquote' } as const;

type MakeNumberedExtras = (number: number, item: string) => HTMLElement[];

export function makeQuestion(
  { text, others, pictures }: StreamQuestion,
  makeExtras: MakeNumberedExtras
): HTMLElement[] {
  const placed = new MessagePictures(pictures);
  const otherTexts = others.length === 0 ? [] : [makeOthers(others, placed)];
  const message = formatMessage(text, placed, makeExtras);
  return [...otherTexts, ...message, ...placed.makeOthers()];
}

function makeOthers(messages: string[], pictures: MessagePictures): HTMLElement {
  const texts = messages.map(message =>
    make('div', { class: 'other' }, ...formatMessage(message, pictures))
  );
  return make('details', {}, make('summary', {}, 'Other messages'), ...texts);
}

function formatMessage(
  text: string,
  pictures: MessagePictures,
  makeExtras: MakeNumberedExtras = () => []
): HTMLElement[] {
  return readMessageBlocks(text).map(block => makeBlock(block, pictures, makeExtras));
}

function makeBlock(
  block: MessageBlock,
  pictures: MessagePictures,
  makeExtras: MakeNumberedExtras
): HTMLElement {
  if (block.kind === 'code') {
    return make('pre', { tabindex: '0' }, block.text);
  }

  if (block.kind === 'bullets') {
    return make('ul', {}, ...makeItems(block.items, pictures));
  }

  if (block.kind === 'numbers') {
    const items = makeItems(block.items, pictures);
    items.forEach((item, index) =>
      item.append(...makeExtras(block.start + index, block.items[index] ?? ''))
    );
    return make('ol', { start: String(block.start) }, ...items);
  }

  return make(TEXT_TAGS[block.kind], {}, ...formatParts(block.text, pictures));
}

function makeItems(items: string[], pictures: MessagePictures): HTMLElement[] {
  return items.map(item => make('li', {}, ...formatParts(item, pictures)));
}

function formatParts(text: string, pictures: MessagePictures): (Node | string)[] {
  return readMessageParts(text).map(part => makePart(part, pictures));
}

function makePart(part: MessagePart, pictures: MessagePictures): Node | string {
  if (part.kind === 'picture') {
    return pictures.makePlaced(part.address, part.text);
  }

  if (part.kind === 'link') {
    return make('a', { href: part.address, target: '_blank', rel: 'noopener' }, part.text);
  }

  if (part.kind === 'code') {
    return make('code', {}, part.text);
  }

  return part.kind === 'bold' ? make('strong', {}, ...formatParts(part.text, pictures)) : part.text;
}
