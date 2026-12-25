import type { GitHub } from '../github-client';
import type { CommandResult } from './command';

const HIDDEN_POST = 'This text is by another account. Only the developer reads it, on GitHub.';

interface Written {
  author: string;
}

interface ItemText<Item> {
  kind: string;
  describe: (item: Item) => string[];
}

interface Post extends Written {
  number: number;
  url: string;
}

export function isByDeveloper({ settings }: GitHub, { author }: Written): boolean {
  return author === settings.developerAccount;
}

export function showDeveloperItems<Item extends Written>(
  github: GitHub,
  items: Item[],
  { kind, describe }: ItemText<Item>
): CommandResult & { data: Item[] } {
  const own = items.filter(item => isByDeveloper(github, item));
  const leftOutLines = describeLeftOut(`${kind} from other accounts`, items.length - own.length);
  return { lines: [...own.flatMap(describe), ...leftOutLines], data: own };
}

export function showDeveloperPost<Item extends Post>(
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

export function describeLeftOut(kind: string, count: number): string[] {
  const rule = 'Only the developer reads them, on GitHub.';
  return count === 0 ? [] : [`${kind} left out: ${count}. ${rule}`, ''];
}
