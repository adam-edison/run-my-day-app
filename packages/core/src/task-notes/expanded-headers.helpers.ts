import { toNoteHeaders } from './task-notes-headings.helpers';
import type { AllHeadersSwitch, ExpandedHeaders, NoteHeader, NoteText } from './task-notes.domain';
import { toNoteBlocks } from './task-notes.helpers';

export const noExpandedHeaders: ExpandedHeaders = {};

export function expandAllHeaders(expanded: ExpandedHeaders, texts: NoteText[]): ExpandedHeaders {
  const keys = texts.map(({ place, text }) => {
    const textKeys = readHeaders(text).map(({ key }) => key);
    return [place, [...new Set([...(expanded[place] ?? []), ...textKeys])]];
  });
  return { ...expanded, ...Object.fromEntries(keys) };
}

export function switchHeader(
  expanded: ExpandedHeaders,
  { place, key }: { place: string; key: string }
): ExpandedHeaders {
  const keys = expanded[place] ?? [];
  const switched = keys.includes(key) ? keys.filter(other => other !== key) : [...keys, key];
  return { ...expanded, [place]: switched };
}

export function switchAllHeaders(expanded: ExpandedHeaders, texts: NoteText[]): ExpandedHeaders {
  if (toAllHeadersSwitch(expanded, texts) === 'expand') {
    return expandAllHeaders(expanded, texts);
  }

  const collapsed = texts.map(({ place }) => [place, []]);
  return { ...expanded, ...Object.fromEntries(collapsed) };
}

export function toAllHeadersSwitch(expanded: ExpandedHeaders, texts: NoteText[]): AllHeadersSwitch {
  const states = texts.flatMap(({ place, text }) =>
    readHeaders(text)
      .filter(header => !header.isEmpty)
      .map(header => expanded[place]?.includes(header.key) ?? false)
  );

  if (states.length === 0) {
    return 'none';
  }

  return states.every(Boolean) ? 'collapse' : 'expand';
}

function readHeaders(text: string): NoteHeader[] {
  const blocks = toNoteBlocks(text);
  return toNoteHeaders(blocks);
}
