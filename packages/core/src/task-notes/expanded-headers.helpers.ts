import { toNoteHeaders } from './task-notes-headings.helpers';
import type {
  AllHeadersSwitch,
  ExpandedHeaders,
  NoteHeader,
  NoteText,
  NoteTextChange,
} from './task-notes.domain';
import { toNoteBlocks } from './task-notes.helpers';

export const noExpandedHeaders: ExpandedHeaders = { keys: {}, editStarts: {} };

export function startNoteEdit(
  { keys, editStarts }: ExpandedHeaders,
  { place, text }: NoteText
): ExpandedHeaders {
  const expandedKeys = keys[place] ?? [];
  return { keys, editStarts: { ...editStarts, [place]: { text, expandedKeys } } };
}

export function changeNoteText(
  { keys, editStarts }: ExpandedHeaders,
  { place, before, after }: NoteTextChange
): ExpandedHeaders {
  const start = editStarts[place] ?? { text: before, expandedKeys: keys[place] ?? [] };
  const headers = readHeaders(after);
  const earlierHeaders = readHeaders(start.text);
  const earlierByKey = matchHeaders(earlierHeaders, headers);

  const expanded = headers.filter(header => {
    const earlier = earlierByKey.get(header.key);
    const hasNewImage = header.imagePaths.some(path => !start.text.includes(path));
    const isNew = earlier === undefined || earlier.isEmpty;
    return isNew || hasNewImage || start.expandedKeys.includes(earlier.key);
  });

  return { keys: { ...keys, [place]: expanded.map(header => header.key) }, editStarts };
}

export function switchHeader(
  { keys, editStarts }: ExpandedHeaders,
  { place, key }: { place: string; key: string }
): ExpandedHeaders {
  const expandedKeys = keys[place] ?? [];
  const switched = expandedKeys.includes(key)
    ? expandedKeys.filter(expandedKey => expandedKey !== key)
    : [...expandedKeys, key];
  return { keys: { ...keys, [place]: switched }, editStarts };
}

export function switchAllHeaders(expanded: ExpandedHeaders, texts: NoteText[]): ExpandedHeaders {
  const isExpanding = toAllHeadersSwitch(expanded, texts) === 'expand';
  const switched = texts.map(({ place, text }) => [
    place,
    isExpanding ? readHeaders(text).map(header => header.key) : [],
  ]);
  return { ...expanded, keys: { ...expanded.keys, ...Object.fromEntries(switched) } };
}

export function toAllHeadersSwitch({ keys }: ExpandedHeaders, texts: NoteText[]): AllHeadersSwitch {
  const states = texts.flatMap(({ place, text }) =>
    readHeaders(text)
      .filter(header => !header.isEmpty)
      .map(header => keys[place]?.includes(header.key) ?? false)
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

function matchHeaders(before: NoteHeader[], after: NoteHeader[]): Map<string, NoteHeader> {
  const startCount = countSameNames(before, after);
  const beforeRest = before.slice(startCount).reverse();
  const afterRest = after.slice(startCount).reverse();
  const endCount = countSameNames(beforeRest, afterRest);
  const beforeMiddle = beforeRest.slice(endCount);
  const afterMiddle = afterRest.slice(endCount);
  const afterStart = after.slice(0, startCount);
  const afterEnd = afterRest.slice(0, endCount);

  return new Map([
    ...pairInOrder(afterStart, before),
    ...pairInOrder(afterEnd, beforeRest),
    ...afterMiddle.flatMap(header => {
      const sameNames = beforeMiddle.filter(({ name }) => name === header.name);
      return pairInOrder([header], sameNames);
    }),
  ]);
}

function pairInOrder(headers: NoteHeader[], earlier: NoteHeader[]): [string, NoteHeader][] {
  return earlier.flatMap((header, index) => {
    const match = headers[index];
    return match === undefined ? [] : [[match.key, header]];
  });
}

function countSameNames(first: NoteHeader[], second: NoteHeader[]): number {
  const firstDifference = first.findIndex(({ name }, index) => name !== second[index]?.name);
  return firstDifference === -1 ? first.length : firstDifference;
}
