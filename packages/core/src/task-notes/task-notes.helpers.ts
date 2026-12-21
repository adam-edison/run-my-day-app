import markdownIt, { type Token } from 'markdown-it';

import { isOwnImage, splitImages, toImageBlock } from './task-notes-image.helpers';
import { locate, toCodeSource, toLineStarts, toLocator } from './task-notes-source.helpers';
import type {
  NoteBlock,
  NoteContainer,
  NoteInlineHandler,
  NoteLocator,
  NoteParse,
  NoteSpan,
  NoteSpanStyle,
  NoteTokenHandler,
  StyledText,
} from './task-notes.domain';

const parser = markdownIt('commonmark');

const sectionTagPattern =
  /(<details(?:\s[^>]*)?>|<\/details\s*>|<summary(?:\s[^>]*)?>[\s\S]*?<\/summary\s*>)/i;

const blockHandlers: Record<string, NoteTokenHandler> = {
  inline: addTextBlock,
  bullet_list_open: stack => stack.push({ kind: 'list', isOrdered: false, start: 1, items: [] }),
  ordered_list_open: addOrderedList,
  bullet_list_close: closeContainer,
  ordered_list_close: closeContainer,
  list_item_open: stack => stack.push({ kind: 'item', blocks: [] }),
  list_item_close: closeWithSections,
  blockquote_open: stack => stack.push({ kind: 'quote', blocks: [] }),
  blockquote_close: closeWithSections,
  fence: addCodeBlock,
  code_block: addCodeBlock,
  hr: stack => addBlock(stack, { type: 'rule' }),
  html_block: addHtmlBlock,
};

const inlineHandlers: Record<string, NoteInlineHandler> = {
  text: (style, token) => [toSpan(token.content, style)],
  html_inline: (style, token) => [toSpan(token.content, style)],
  image: (style, token) => [toSpan(token.content, style)],
  softbreak: style => [toSpan(' ', style)],
  hardbreak: style => [toSpan('\n', style)],
  code_inline: (style, token) => [{ ...toSpan(token.content, style), isCode: true }],
  strong_open: style => changeStyle(() => (style.boldDepth += 1)),
  strong_close: style => changeStyle(() => (style.boldDepth -= 1)),
  em_open: style => changeStyle(() => (style.italicDepth += 1)),
  em_close: style => changeStyle(() => (style.italicDepth -= 1)),
  link_open: openLink,
  link_close: style => changeStyle(() => style.hrefs.pop()),
};

export function toNoteBlocks(notes: string): NoteBlock[] {
  const root: NoteContainer = { kind: 'root', blocks: [] };
  const stack: NoteContainer[] = [root];
  const tokens = parser.parse(notes, {});
  const lineStarts = toLineStarts(notes);

  tokens.forEach((token, index) =>
    blockHandlers[token.type]?.(stack, token, { notes, lineStarts, previous: tokens[index - 1] })
  );

  while (stack.length > 1) {
    closeContainer(stack);
  }

  return root.blocks;
}

function addCodeBlock(stack: NoteContainer[], token: Token, parse: NoteParse): void {
  const text = token.content.trimEnd();
  const source = toCodeSource(token, parse, text);
  addBlock(stack, { type: 'code', text, ...source });
}

function addTextBlock(stack: NoteContainer[], token: Token, parse: NoteParse): void {
  const { previous } = parse;
  const locator = toLocator(token, parse);

  if (previous?.type === 'heading_open') {
    const spans = toSpans(token.children ?? [], locator);
    const levelText = previous.tag.slice(1);
    const level = Number(levelText);
    addBlock(stack, { type: 'heading', level, spans });
    return;
  }

  const pieces = splitImages(token.children ?? []);

  for (const piece of pieces) {
    addParagraphPiece(stack, piece, locator);
  }
}

function addParagraphPiece(stack: NoteContainer[], piece: Token[], locator: NoteLocator): void {
  const [first] = piece;

  if (piece.length === 1 && first !== undefined && isOwnImage(first)) {
    const imageBlock = toImageBlock(first, locator);
    addBlock(stack, imageBlock);
    return;
  }

  const spans = toSpans(piece, locator);
  const hasText = spans.some(span => span.text.trim() !== '');

  if (hasText) {
    addBlock(stack, { type: 'paragraph', spans });
  }
}

function addHtmlBlock(stack: NoteContainer[], token: Token, parse: NoteParse): void {
  const pieces = token.content.split(sectionTagPattern);
  const locator = toLocator(token, parse);

  for (const piece of pieces) {
    addHtmlPiece(stack, piece, locator);
  }
}

function addHtmlPiece(stack: NoteContainer[], piece: string, locator: NoteLocator): void {
  const top = stack.at(-1);
  const text = piece.trim();
  const isOpening = /^<details[\s>]/i.test(piece);
  const isClosing = /^<\/details/i.test(piece);
  const isSummary = /^<summary[\s>]/i.test(piece);

  if (isOpening) {
    stack.push({ kind: 'section', summary: null, blocks: [] });
  } else if (isClosing && top?.kind === 'section') {
    closeContainer(stack);
  } else if (isSummary && top?.kind === 'section' && top.summary === null) {
    const summary = piece.replace(/^<summary[^>]*>|<\/summary\s*>$/gi, '');
    top.summary = summary.trim();
  } else if (text !== '') {
    addPlainText(stack, text, locator);
  }
}

function addPlainText(stack: NoteContainer[], text: string, locator: NoteLocator): void {
  const style = plainStyle();
  const plainText = toSpan(text, style);
  const span = locate(locator, plainText);
  addBlock(stack, { type: 'paragraph', spans: [span] });
}

function plainStyle(): NoteSpanStyle {
  return { boldDepth: 0, italicDepth: 0, hrefs: [] };
}

function closeWithSections(stack: NoteContainer[]): void {
  while (stack.at(-1)?.kind === 'section') {
    closeContainer(stack);
  }

  closeContainer(stack);
}

function closeContainer(stack: NoteContainer[]): void {
  const container = stack.pop();
  const parent = stack.at(-1);

  if (container === undefined || parent === undefined) {
    return;
  }

  if (container.kind === 'item' && parent.kind === 'list') {
    parent.items.push(container.blocks);
  } else {
    const block = toBlock(container);
    addBlock(stack, block);
  }
}

function toBlock(container: NoteContainer): NoteBlock {
  if (container.kind === 'list') {
    const { isOrdered, start, items } = container;
    return { type: 'list', isOrdered, start, items };
  }

  if (container.kind === 'section') {
    return { type: 'section', summary: container.summary ?? 'Details', blocks: container.blocks };
  }

  return { type: 'quote', blocks: container.blocks };
}

function addBlock(stack: NoteContainer[], block: NoteBlock): void {
  const container = stack.at(-1);

  if (container !== undefined && container.kind !== 'list') {
    container.blocks.push(block);
  }
}

function addOrderedList(stack: NoteContainer[], token: Token): void {
  const startText = token.attrGet('start') ?? 1;
  const start = Number(startText);
  stack.push({ kind: 'list', isOrdered: true, start, items: [] });
}

function openLink(style: NoteSpanStyle, token: Token): StyledText[] {
  const href = token.attrGet('href') ?? '';
  const hrefText = String(href);
  const hasScheme = /^[a-z][a-z\d+.-]*:/i.test(hrefText);
  style.hrefs.push(hasScheme ? hrefText : null);
  return [];
}

function toSpans(tokens: Token[], locator: NoteLocator): NoteSpan[] {
  const style = plainStyle();

  return tokens.flatMap(token => {
    const texts = inlineHandlers[token.type]?.(style, token) ?? [];
    const needle = token.type === 'softbreak' ? '\n' : undefined;
    return texts.map(text => locate(locator, text, needle));
  });
}

function changeStyle(change: () => unknown): StyledText[] {
  change();
  return [];
}

function toSpan(text: string, style: NoteSpanStyle): StyledText {
  return {
    text,
    isBold: style.boldDepth > 0,
    isItalic: style.italicDepth > 0,
    isCode: false,
    href: style.hrefs.at(-1) ?? null,
  };
}
