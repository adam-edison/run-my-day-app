import {
  readMessageBlocks,
  readMessageParts,
  type MessageBlock,
  type MessagePart,
} from '../message-text.domain';
import type { StreamQuestion } from '../hand-test.domain';
import { make, makePictureButton } from './elements';

const TEXT_TAGS = { paragraph: 'p', heading: 'h3', quote: 'blockquote' } as const;

type MakeNumberedExtras = (number: number, item: string) => HTMLElement[];

export function makeQuestion(
  { text, earlier, pictures }: StreamQuestion,
  makeExtras: MakeNumberedExtras
): HTMLElement[] {
  const shots = pictures.map(({ address, caption }) =>
    make('div', { class: 'shot' }, makePictureButton(address, caption || 'picture'))
  );
  const captions = [...new Set(pictures.map(({ caption }) => caption))].filter(Boolean);
  return [
    ...(earlier.length === 0 ? [] : [makeEarlier(earlier)]),
    ...formatMessage(text, makeExtras),
    ...(shots.length === 0 ? [] : [make('div', { class: 'shots' }, ...shots)]),
    ...captions.map(caption => make('p', { class: 'soft' }, caption)),
  ];
}

function makeEarlier(messages: string[]): HTMLElement {
  const texts = messages.map(message =>
    make('div', { class: 'earlier' }, ...formatMessage(message))
  );
  return make('details', {}, make('summary', {}, 'Earlier messages'), ...texts);
}

function formatMessage(text: string, makeExtras: MakeNumberedExtras = () => []): HTMLElement[] {
  return readMessageBlocks(text).map(block => makeBlock(block, makeExtras));
}

function makeBlock(block: MessageBlock, makeExtras: MakeNumberedExtras): HTMLElement {
  if (block.kind === 'code') {
    return make('pre', { tabindex: '0' }, block.text);
  }

  if (block.kind === 'bullets') {
    return make('ul', {}, ...makeItems(block.items));
  }

  if (block.kind === 'numbers') {
    const items = makeItems(block.items);
    items.forEach((item, index) =>
      item.append(...makeExtras(block.start + index, block.items[index] ?? ''))
    );
    return make('ol', { start: String(block.start) }, ...items);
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
