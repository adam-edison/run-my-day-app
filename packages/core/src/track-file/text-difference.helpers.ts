import type { ComparedText } from './track-file.domain';

const LETTER_GROUP_COUNT = 32;

export function toComparedText(text: string): ComparedText {
  const letterCounts = new Uint16Array(LETTER_GROUP_COUNT);

  for (let index = 0; index < text.length; index += 1) {
    const group = text.charCodeAt(index) % LETTER_GROUP_COUNT;
    letterCounts[group] = (letterCounts[group] ?? 0) + 1;
  }

  return { text, letterCounts };
}

export function toTextDifference(first: ComparedText, second: ComparedText): number {
  const longest = Math.max(first.text.length, second.text.length, 1);
  return countEdits(first.text, second.text) / longest;
}

export function toLeastTextDifference(first: ComparedText, second: ComparedText): number {
  const longest = Math.max(first.text.length, second.text.length);
  return (longest - countSharedLetters(first, second)) / Math.max(longest, 1);
}

function countSharedLetters(first: ComparedText, second: ComparedText): number {
  let shared = 0;

  for (let group = 0; group < LETTER_GROUP_COUNT; group += 1) {
    shared += Math.min(first.letterCounts[group] ?? 0, second.letterCounts[group] ?? 0);
  }

  return shared;
}

function countEdits(first: string, second: string): number {
  const edits = Uint16Array.from({ length: second.length + 1 }, (_, index) => index);

  for (let row = 1; row <= first.length; row += 1) {
    let diagonal = row - 1;
    let left = row;
    edits[0] = row;

    for (let column = 1; column <= second.length; column += 1) {
      const above = edits[column] ?? 0;
      const isSameLetter = first.charCodeAt(row - 1) === second.charCodeAt(column - 1);
      left = Math.min(diagonal + (isSameLetter ? 0 : 1), above + 1, left + 1);
      edits[column] = left;
      diagonal = above;
    }
  }

  return edits[second.length] ?? 0;
}
