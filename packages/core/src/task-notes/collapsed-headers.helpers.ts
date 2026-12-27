import { toNoteHeaders } from './task-notes-headings.helpers';
import type { AllHeadersSwitch, CollapsedHeaders, NoteHeader, NoteText } from './task-notes.domain';
import { toNoteBlocks } from './task-notes.helpers';

export const noCollapsedHeaders: CollapsedHeaders = {};

export function expandHeaders(collapsed: CollapsedHeaders, place: string): CollapsedHeaders {
  return { ...collapsed, [place]: [] };
}

export function switchHeader(
  collapsed: CollapsedHeaders,
  { place, key }: { place: string; key: string }
): CollapsedHeaders {
  const keys = collapsed[place] ?? [];
  const switched = keys.includes(key) ? keys.filter(other => other !== key) : [...keys, key];
  return { ...collapsed, [place]: switched };
}

export function switchAllHeaders(collapsed: CollapsedHeaders, texts: NoteText[]): CollapsedHeaders {
  const isCollapsing = toAllHeadersSwitch(collapsed, texts) === 'collapse';
  const switched = texts.map(({ place, text }) => [
    place,
    isCollapsing ? readHeaders(text).map(({ key }) => key) : [],
  ]);
  return { ...collapsed, ...Object.fromEntries(switched) };
}

export function toAllHeadersSwitch(
  collapsed: CollapsedHeaders,
  texts: NoteText[]
): AllHeadersSwitch {
  const states = texts.flatMap(({ place, text }) =>
    readHeaders(text)
      .filter(header => !header.isEmpty)
      .map(header => collapsed[place]?.includes(header.key) ?? false)
  );

  if (states.length === 0) {
    return 'none';
  }

  return states.some(Boolean) ? 'expand' : 'collapse';
}

function readHeaders(text: string): NoteHeader[] {
  const blocks = toNoteBlocks(text);
  return toNoteHeaders(blocks);
}
