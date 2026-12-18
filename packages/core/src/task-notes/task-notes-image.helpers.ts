import type { Token } from 'markdown-it';

import { isImagePath } from '../task-image/task-image.helpers';
import type { NoteBlock, NoteLocator } from './task-notes.domain';
import { locateImage } from './task-notes-source.helpers';

export function splitImages(tokens: Token[]): Token[][] {
  const pieces: Token[][] = [[]];

  for (const token of tokens) {
    if (isOwnImage(token)) {
      pieces.push([token], []);
    } else {
      pieces.at(-1)?.push(token);
    }
  }

  return pieces.filter(piece => piece.length > 0);
}

export function isOwnImage(token: Token): boolean {
  const path = toImageSource(token);
  return token.type === 'image' && isImagePath(path);
}

export function toImageBlock(token: Token, locator: NoteLocator): NoteBlock {
  const path = toImageSource(token);
  const source = locateImage(locator, path);
  return { type: 'image', path, altText: token.content, ...source };
}

function toImageSource(token: Token): string {
  const source = token.attrGet('src') ?? '';
  return String(source);
}
