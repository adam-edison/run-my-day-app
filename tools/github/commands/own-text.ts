import type { GitHub } from '../github-client';
import type { CommandResult } from './command';

const HIDDEN_POST = 'Another account wrote this, so its text is left out. Read it on GitHub.';
const HIDDEN_ITEMS = 'Left out, because other accounts wrote it';

interface Written {
  author: string;
}

interface Post extends Written {
  number: number;
  url: string;
}

export function isByDeveloper({ settings }: GitHub, { author }: Written): boolean {
  return author === settings.developerAccount;
}

export function showOwnItems<Item extends Written>(
  github: GitHub,
  items: Item[],
  describe: (item: Item) => string[]
): CommandResult & { data: Item[] } {
  const own = items.filter(item => isByDeveloper(github, item));
  const leftOutLines = describeLeftOut(HIDDEN_ITEMS, items.length - own.length);
  return { lines: [...own.flatMap(describe), ...leftOutLines], data: own };
}

export function showOwnPost<Item extends Post>(
  github: GitHub,
  post: Item,
  describe: (post: Item) => string[]
): CommandResult & { data: object } {
  if (isByDeveloper(github, post)) {
    return { lines: describe(post), data: post };
  }

  const { number, url } = post;
  return { lines: [`#${number}`, url, '', HIDDEN_POST, ''], data: { number, url } };
}

export function describeLeftOut(reason: string, count: number): string[] {
  return count === 0 ? [] : [`${reason}: ${count}. Read it on GitHub.`, ''];
}
