import type { CatalogTrack } from './music-library.domain';

const fileNameRules: [RegExp, string][] = [
  [/^.*\//, ''],
  [/\.[^.]*$/, ''],
];

const trackNumberRule: [RegExp, string] = [
  /^(?:0\d*(?!\d)|\d+(?=\s*[._-]))[\s._-]*(?=.*[\p{L}\p{N}])/u,
  '',
];

const spaceRules: [RegExp, string][] = [
  [/_/g, ' '],
  [/(\S)-(?=\S)/g, '$1 '],
  [/\s+/g, ' '],
];

const wordStart = /(?:^|\s)[("'[]*\p{Ll}/gu;

export function toShownTitle({ title, path }: Pick<CatalogTrack, 'title' | 'path'>): string {
  return title ?? toCleanName(path, [...fileNameRules, trackNumberRule, ...spaceRules]);
}

export function toFileTitle(fileName: string): string {
  return toCleanName(fileName, [...fileNameRules, ...spaceRules]);
}

function toCleanName(path: string, rules: [RegExp, string][]): string {
  const typedPath = path.normalize('NFC');
  const cleaned = rules.reduce((text, [pattern, value]) => text.replace(pattern, value), typedPath);
  return cleaned.trim().replace(wordStart, start => start.toLocaleUpperCase());
}
