import type { Token } from 'markdown-it';

import type {
  NoteLocator,
  NoteParse,
  NoteSource,
  NoteSpan,
  StyledText,
  TextSearch,
} from './task-notes.domain';

export function toLineStarts(notes: string): number[] {
  const lines = notes.split('\n');
  let offset = 0;

  return lines.map(line => {
    const start = offset;
    offset += line.length + 1;
    return start;
  });
}

export function toLocator(token: Token, parse: NoteParse): NoteLocator {
  const [line = 0, lastLine = 0] = token.map ?? [];
  const end = parse.lineStarts[lastLine] ?? parse.notes.length;
  const start = findTextStart(parse, { line, end, text: token.content });
  return { notes: parse.notes, start, end, cursor: start };
}

export function toCodeSource(token: Token, parse: NoteParse, text: string): NoteSource {
  const [firstLine = 0] = token.map ?? [];
  const line = token.type === 'fence' ? firstLine + 1 : firstLine;
  const sourceOffset = findTextStart(parse, { line, end: parse.notes.length, text });
  const isSourceExact = parse.notes.startsWith(text, sourceOffset);
  return { sourceOffset, isSourceExact };
}

export function locate(locator: NoteLocator, text: StyledText): NoteSpan {
  const needle = text.text;
  const index = locator.notes.indexOf(needle, locator.cursor);
  const isSourceExact = index !== -1 && index + needle.length <= locator.end;

  if (!isSourceExact) {
    return { ...text, sourceOffset: locator.start, isSourceExact };
  }

  locator.cursor = index + needle.length;
  return { ...text, sourceOffset: index, isSourceExact };
}

export function locateImage(locator: NoteLocator, path: string): NoteSource {
  const index = locator.notes.indexOf('![', locator.cursor);
  const pathIndex = locator.notes.indexOf(path, index);
  const isSourceExact = index !== -1 && pathIndex !== -1 && pathIndex < locator.end;

  if (!isSourceExact) {
    return { sourceOffset: locator.start, isSourceExact };
  }

  locator.cursor = pathIndex + path.length;
  return { sourceOffset: index, isSourceExact };
}

function findTextStart(parse: NoteParse, { line, end, text }: TextSearch): number {
  const lineStart = parse.lineStarts[line] ?? parse.notes.length;
  const firstText = text.split('\n')[0] ?? '';
  const textStart = parse.notes.indexOf(firstText, lineStart);
  return textStart === -1 || textStart > end ? lineStart : textStart;
}
