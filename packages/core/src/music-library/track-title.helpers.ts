import type { CatalogTrack } from './music-library.domain';

const titleRules: readonly (readonly [RegExp, string])[] = [
  [/^.*\//, ''],
  [/\.[^.]*$/, ''],
  [/^(?:0\d+[\s._-]+|\d{1,3}\s*[._-]\s*)(?=.*[\p{L}\p{N}])/u, ''],
  [/_/g, ' '],
  [/(\S)-(?=\S)/g, '$1 '],
  [/\s+/g, ' '],
];

const wordStart = /(?:^|\s)[("'[]*\p{Ll}/gu;

export function toShownTitle({ title, path }: Pick<CatalogTrack, 'title' | 'path'>): string {
  return title ?? toTitleFromPath(path);
}

function toTitleFromPath(path: string): string {
  const cleaned = titleRules.reduce((text, [pattern, value]) => text.replace(pattern, value), path);
  return cleaned.trim().replace(wordStart, start => start.toLocaleUpperCase());
}
