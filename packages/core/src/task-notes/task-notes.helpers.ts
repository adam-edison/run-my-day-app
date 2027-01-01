import markdownIt, { type Token } from 'markdown-it';

import { nestUnderHeadings } from './task-notes-headings.helpers';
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

const lineBreak = '\n';

const blockHandlers: Record<string, NoteTokenHandler> = {
  inline: addTextBlock,
  bullet_list_open: stack => stack.push({ kind: 'list', isOrdered: false, start: 1, items: [] }),
  ordered_list_open: addOrderedList,
  bullet_list_close: closeContainer,
  ordered_list_close: closeContainer,
  list_item_open: stack => stack.push({ kind: 'item', blocks: [] }),
  list_item_close: closeContainer,
  blockquote_open: stack => stack.push({ kind: 'quote', blocks: [] }),
  blockquote_close: closeContainer,
  fence: addCodeBlock,
  code_block: addCodeBlock,
  hr: stack => addBlock(stack, { type: 'rule' }),
  html_block: addHtmlBlock,
};

const inlineHandlers: Record<string, NoteInlineHandler> = {
  text: (style, token) => [toSpan(token.content, style)],
  html_inline: (style, token) => [toSpan(token.content, style)],
  image: (style, token) => [toSpan(token.content, style)],
  softbreak: style => [toSpan(lineBreak, style)],
  hardbreak: style => [toSpan(lineBreak, style)],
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
  const headingCounts = new Map<string, number>();

  tokens.forEach((token, index) => {
    const previous = tokens[index - 1];
    blockHandlers[token.type]?.(stack, token, { notes, lineStarts, headingCounts, previous });
  });

  return nestUnderHeadings(root.blocks);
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
    const key = toHeadingKey(`${levelText} ${token.content}`, parse);
    addBlock(stack, { type: 'heading', key, level, spans, blocks: [] });
    return;
  }

  const pieces = splitImages(token.children ?? []);

  for (const piece of pieces) {
    addParagraphPiece(stack, piece, locator);
  }
}

function toHeadingKey(name: string, { headingCounts }: NoteParse): string {
  const count = (headingCounts.get(name) ?? 0) + 1;
  headingCounts.set(name, count);
  return `${count} ${name}`;
}

function addParagraphPiece(stack: NoteContainer[], piece: Token[], locator: NoteLocator): void {
  const [first] = piece;

  if (piece.length === 1 && first !== undefined && isOwnImage(first)) {
    const imageBlock = toImageBlock(first, locator);
    addBlock(stack, imageBlock);
    return;
  }

  const allSpans = toSpans(piece, locator);
  const spans = dropOuterLineBreaks(allSpans);
  const hasText = spans.some(hasVisibleText);

  if (hasText) {
    addBlock(stack, { type: 'paragraph', spans });
  }
}

function dropOuterLineBreaks(spans: NoteSpan[]): NoteSpan[] {
  const firstText = spans.findIndex(hasVisibleText);
  const lastText = spans.findLastIndex(hasVisibleText);
  return spans.filter(
    (span, index) => span.text !== lineBreak || (index > firstText && index < lastText)
  );
}

function hasVisibleText(span: NoteSpan): boolean {
  return span.text.trim() !== '';
}

function addHtmlBlock(stack: NoteContainer[], token: Token, parse: NoteParse): void {
  const locator = toLocator(token, parse);
  const style = plainStyle();
  const text = token.content.trim();
  const plainText = toSpan(text, style);
  const span = locate(locator, plainText);
  addBlock(stack, { type: 'paragraph', spans: [span] });
}

function plainStyle(): NoteSpanStyle {
  return { boldDepth: 0, italicDepth: 0, hrefs: [] };
}

function closeContainer(stack: NoteContainer[]): void {
  const container = stack.pop();
  const parent = stack.at(-1);

  if (container === undefined || parent === undefined) {
    return;
  }

  if (container.kind === 'item' && parent.kind === 'list') {
    const blocks = nestUnderHeadings(container.blocks);
    parent.items.push(blocks);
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

  return { type: 'quote', blocks: nestUnderHeadings(container.blocks) };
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
    return texts.map(text => locate(locator, text));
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
